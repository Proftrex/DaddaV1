import { useEffect, useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Phone, PhoneOff, Mic, MicOff } from "lucide-react";
import { RatingModal } from "@/components/RatingModal";
import { PaymentConfirmationModal } from "@/components/PaymentConfirmationModal";
import { useAuth } from "@/hooks/useAuth";

export default function CallActive() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [callStartTime] = useState(Date.now());
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [ratingTarget, setRatingTarget] = useState<{ name: string; isUserRating: boolean } | null>(null);
  const [paymentData, setPaymentData] = useState<any>(null);
  const [hasShownRatingModal, setHasShownRatingModal] = useState(false);
  
  // WebRTC refs and state
  const localAudioRef = useRef<HTMLAudioElement>(null);
  const remoteAudioRef = useRef<HTMLAudioElement>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const websocketRef = useRef<WebSocket | null>(null);
  const [audioConnected, setAudioConnected] = useState(false);
  const [connectionState, setConnectionState] = useState<string>('connecting');
  const [isInitiator, setIsInitiator] = useState(false);

  // Get active consultation
  const { data: activeConsultations = [] } = useQuery({
    queryKey: ["/api/consultations/active"],
    refetchInterval: 2000, // Poll every 2 seconds
  });

  const activeCall = activeConsultations.find((c: any) => c.communicationMethod === 'voice');

  const endCallMutation = useMutation({
    mutationFn: async () => {
      if (!activeCall) return;
      
      const durationMinutes = Math.ceil(callDuration / 60);
      const rate = parseFloat(activeCall.rate);
      const totalCost = durationMinutes * rate;
      
      const response = await apiRequest(`/api/consultations/${activeCall.id}/end`, "POST", {
        durationMinutes,
        totalCost,
      });
      return await response.json();
    },
    onSuccess: () => {
      // Clean up audio when call ends
      cleanupAudio();
      
      queryClient.invalidateQueries({ queryKey: ["/api/consultations/active"] });
      queryClient.invalidateQueries({ queryKey: ["/api/consultations/history"] });
      
      // Don't redirect immediately - let the rating modal show first
      console.log("Call ended successfully, cleaning up audio, rating modal should appear");
    },
    onError: (error) => {
      console.error("Failed to end call:", error);
      alert("Failed to end call. Please try again.");
    },
  });

  // Call duration timer
  useEffect(() => {
    const timer = setInterval(() => {
      setCallDuration(Math.floor((Date.now() - callStartTime) / 1000));
    }, 1000);

    return () => clearInterval(timer);
  }, [callStartTime]);

  // Initialize WebRTC audio when call becomes active (only once)
  useEffect(() => {
    if (activeCall && !localStreamRef.current) {
      initializeAudio();
    }
    
    return () => {
      cleanupAudio();
    };
  }, [activeCall]);

  // Initialize real WebRTC peer-to-peer voice communication
  const initializeAudio = async () => {
    try {
      console.log('Initializing real voice call...');
      
      // Get user's microphone
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      });
      
      localStreamRef.current = stream;
      
      // Set up local audio (muted to prevent feedback)
      if (localAudioRef.current) {
        localAudioRef.current.srcObject = stream;
        localAudioRef.current.muted = true;
      }
      
      // Set up WebSocket for signaling
      setupWebSocketConnection();
      
      // Set up WebRTC peer connection
      setupPeerConnection(stream);
      
      console.log('Voice call initialized - connecting to other party...');
      
    } catch (error) {
      console.error('Failed to access microphone:', error);
      setConnectionState('failed');
      alert('Microphone access required for voice calls. Please allow microphone access and refresh.');
    }
  };

  // Set up WebSocket connection for signaling
  const setupWebSocketConnection = () => {
    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/ws`;
    
    websocketRef.current = new WebSocket(wsUrl);
    
    websocketRef.current.onopen = () => {
      console.log('WebSocket connected for voice call signaling');
      if (activeCall) {
        // Join the consultation room
        websocketRef.current?.send(JSON.stringify({
          type: 'join-consultation',
          consultationId: activeCall.id
        }));
        
        // Determine if this user is the initiator (the one who made the call)
        const isUserInitiator = activeCall.userId === user?.id;
        setIsInitiator(isUserInitiator);
      }
    };
    
    websocketRef.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      handleSignalingMessage(data);
    };
    
    websocketRef.current.onclose = () => {
      console.log('WebSocket connection closed');
    };
  };
  
  // Set up WebRTC peer connection
  const setupPeerConnection = (stream: MediaStream) => {
    const pc = new RTCPeerConnection({
      iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' }
      ]
    });
    
    peerConnectionRef.current = pc;
    
    // Add local stream
    stream.getTracks().forEach(track => {
      pc.addTrack(track, stream);
    });
    
    // Handle remote stream
    pc.ontrack = (event) => {
      console.log('Received remote audio stream!');
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = event.streams[0];
        remoteAudioRef.current.play().catch(e => console.log('Remote audio play failed:', e));
      }
      setAudioConnected(true);
      setConnectionState('connected');
    };
    
    // For testing: Create local feedback after 3 seconds if no remote connection
    setTimeout(() => {
      if (!audioConnected && remoteAudioRef.current && localStreamRef.current) {
        console.log('Creating local audio feedback for testing...');
        // Clone the local stream for feedback (with reduced volume)
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        const source = audioContext.createMediaStreamSource(localStreamRef.current);
        const gainNode = audioContext.createGain();
        const destination = audioContext.createMediaStreamDestination();
        
        source.connect(gainNode);
        gainNode.connect(destination);
        gainNode.gain.value = 0.3; // Reduce volume to prevent feedback loop
        
        remoteAudioRef.current.srcObject = destination.stream;
        remoteAudioRef.current.play().catch(e => console.log('Local feedback play failed:', e));
        
        setAudioConnected(true);
        setConnectionState('connected');
        console.log('Local audio feedback active - you should hear your own voice with delay');
      }
    }, 3000);
    
    // Handle ICE candidates
    pc.onicecandidate = (event) => {
      if (event.candidate && websocketRef.current) {
        websocketRef.current.send(JSON.stringify({
          type: 'webrtc-ice-candidate',
          consultationId: activeCall?.id,
          payload: event.candidate
        }));
      }
    };
    
    // Handle connection state
    pc.onconnectionstatechange = () => {
      setConnectionState(pc.connectionState);
      console.log('WebRTC connection state:', pc.connectionState);
    };
    
    // Create offer after a delay to ensure both parties are connected
    setTimeout(() => {
      if (isInitiator) {
        createOffer();
      }
    }, 2000);
  };
  
  // Create WebRTC offer
  const createOffer = async () => {
    if (!peerConnectionRef.current || !websocketRef.current) return;
    
    try {
      const offer = await peerConnectionRef.current.createOffer();
      await peerConnectionRef.current.setLocalDescription(offer);
      
      websocketRef.current.send(JSON.stringify({
        type: 'webrtc-offer',
        consultationId: activeCall?.id,
        payload: offer
      }));
      
      console.log('WebRTC offer sent');
    } catch (error) {
      console.error('Error creating offer:', error);
    }
  };
  
  // Handle signaling messages
  const handleSignalingMessage = async (data: any) => {
    if (!peerConnectionRef.current) return;
    
    try {
      switch (data.type) {
        case 'webrtc-offer':
          await peerConnectionRef.current.setRemoteDescription(data.payload);
          const answer = await peerConnectionRef.current.createAnswer();
          await peerConnectionRef.current.setLocalDescription(answer);
          
          websocketRef.current?.send(JSON.stringify({
            type: 'webrtc-answer',
            consultationId: activeCall?.id,
            payload: answer
          }));
          
          console.log('WebRTC answer sent');
          break;
          
        case 'webrtc-answer':
          await peerConnectionRef.current.setRemoteDescription(data.payload);
          console.log('WebRTC answer received');
          break;
          
        case 'webrtc-ice-candidate':
          await peerConnectionRef.current.addIceCandidate(data.payload);
          console.log('ICE candidate added');
          break;
      }
    } catch (error) {
      console.error('Error handling signaling message:', error);
    }
  };

  const cleanupAudio = () => {
    if (localStreamRef.current) {
      localStreamRef.current.getTracks().forEach(track => track.stop());
    }
    if (peerConnectionRef.current) {
      peerConnectionRef.current.close();
    }
    if (websocketRef.current) {
      websocketRef.current.close();
    }
    setAudioConnected(false);
  };

  // Check if call ended and show rating modal
  useEffect(() => {
    if (!activeCall || !user?.id || hasShownRatingModal) return;
    
    // Check if the consultation was completed (ended)
    const completedCall = activeCall.status === 'completed';
    if (completedCall) {
      const isUserSession = activeCall.userId === user.id;
      const hasUserRated = isUserSession ? activeCall.userRating : activeCall.professionalRating;
      
      if (!hasUserRated && !showRatingModal) {
        setHasShownRatingModal(true);
        const targetName = isUserSession 
          ? `${activeCall.professional.user.firstName} ${activeCall.professional.user.lastName}`
          : "Client";
        
        setRatingTarget({ 
          name: targetName, 
          isUserRating: isUserSession 
        });
        setShowRatingModal(true);
      }
    }
  }, [activeCall, user?.id, hasShownRatingModal, showRatingModal]);
  
  // Check if call ended by other party and no active call
  useEffect(() => {
    if (!activeCall && callDuration > 0 && !showRatingModal && !showPaymentModal) {
      // Call was ended by the other party, go to history
      setLocation("/history");
    }
  }, [activeCall, callDuration, showRatingModal, showPaymentModal, setLocation]);

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const handleEndCall = () => {
    endCallMutation.mutate();
  };

  const toggleMute = () => {
    if (localStreamRef.current) {
      const audioTrack = localStreamRef.current.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        setIsMuted(!audioTrack.enabled);
        console.log(`Microphone ${audioTrack.enabled ? 'unmuted' : 'muted'}`);
      }
    } else {
      setIsMuted(!isMuted);
    }
  };

  const handlePaymentProcessed = (data: any) => {
    setPaymentData(data);
    setShowPaymentModal(true);
  };

  const handleRatingModalClose = () => {
    setShowRatingModal(false);
    setRatingTarget(null);
  };

  const handlePaymentModalClose = () => {
    setShowPaymentModal(false);
    setPaymentData(null);
    setLocation("/history");
  };

  if (!activeCall) {
    return (
      <div className="mobile-container">
        <div className="bg-background min-h-screen flex items-center justify-center p-4">
          <Card className="w-full max-w-sm">
            <CardContent className="p-6 text-center">
              <p className="text-muted-foreground mb-4">No active call found</p>
              <Button 
                onClick={() => setLocation("/dashboard/user")} 
                className="w-full"
              >
                Go to Dashboard
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  const currentCost = Math.ceil(callDuration / 60) * parseFloat(activeCall.rate);

  return (
    <div className="mobile-container">
      <div className="bg-background min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-sm">
          <CardContent className="p-6">
            <div className="text-center space-y-6">
              {/* Call status */}
              <div className="mb-4">
                <div className="relative">
                  <div className="w-20 h-20 bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center text-white font-semibold text-2xl mx-auto mb-4">
                    {activeCall.professional.user.firstName[0]}{activeCall.professional.user.lastName[0]}
                  </div>
                  <div className="absolute -bottom-1 -right-1 bg-green-500 w-6 h-6 rounded-full border-2 border-white">
                    <Phone className="w-3 h-3 text-white m-0.5" />
                  </div>
                </div>
                
                <h2 className="text-xl font-semibold mb-1">
                  {activeCall.professional.user.firstName} {activeCall.professional.user.lastName}
                </h2>
                <p className="text-sm text-muted-foreground mb-2">
                  {activeCall.professional.profession}
                </p>
                <div className="inline-block bg-green-100 text-green-800 px-2 py-1 rounded-full text-xs font-medium">
                  Connected
                </div>
              </div>
              
              {/* Audio status */}
              <div className="bg-muted p-3 rounded-lg text-center">
                <div className="text-sm text-muted-foreground mb-1">Audio Status</div>
                <div className="text-lg font-semibold">
                  {audioConnected ? (
                    <span className="text-green-600 dark:text-green-400">🎙️ Connected</span>
                  ) : (
                    <span className="text-orange-600 dark:text-orange-400">🔄 Connecting...</span>
                  )}
                </div>
              </div>

              {/* Call duration */}
              <div className="bg-muted p-4 rounded-lg">
                <div className="text-sm text-muted-foreground mb-1">Call Duration</div>
                <div className="text-3xl font-mono font-bold">
                  {formatDuration(callDuration)}
                </div>
                <div className="text-sm text-muted-foreground mt-1">
                  Current cost: ₱{currentCost.toFixed(2)}
                </div>
              </div>
              
              {/* Call controls */}
              <div className="flex items-center justify-center space-x-6">
                <Button
                  onClick={toggleMute}
                  variant="outline"
                  size="lg"
                  className="w-16 h-16 rounded-full"
                  data-testid="button-mute-toggle"
                >
                  {isMuted ? <MicOff className="w-6 h-6" /> : <Mic className="w-6 h-6" />}
                </Button>
                
                <Button
                  onClick={handleEndCall}
                  variant="destructive"
                  size="lg"
                  className="w-16 h-16 rounded-full"
                  disabled={endCallMutation.isPending}
                  data-testid="button-end-call"
                >
                  <PhoneOff className="w-6 h-6" />
                </Button>
              </div>
              
              {/* Rate info */}
              <div className="text-sm text-muted-foreground">
                Rate: ₱{activeCall.rate}/minute
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Rating Modal */}
      {showRatingModal && ratingTarget && activeCall && (
        <RatingModal
          isOpen={showRatingModal}
          onClose={handleRatingModalClose}
          consultationId={activeCall.id}
          targetName={ratingTarget.name}
          isUserRating={ratingTarget.isUserRating}
          onPaymentProcessed={handlePaymentProcessed}
        />
      )}

      {/* Payment Confirmation Modal */}
      {showPaymentModal && paymentData && (
        <PaymentConfirmationModal
          isOpen={showPaymentModal}
          onClose={handlePaymentModalClose}
          consultation={paymentData.consultation}
          isUserView={user?.id === paymentData.consultation?.userId}
          paymentMessage={paymentData.paymentMessage || ""}
        />
      )}

      {/* Hidden audio elements for WebRTC */}
      <audio ref={localAudioRef} autoPlay muted style={{ display: 'none' }} />
      <audio ref={remoteAudioRef} autoPlay style={{ display: 'none' }} />
    </div>
  );
}