import { useEffect, useState, useRef } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Phone, PhoneOff, Mic, MicOff, Volume2, PhoneCall } from "lucide-react";
import { RatingModal } from "@/components/RatingModal";
import { PaymentConfirmationModal } from "@/components/PaymentConfirmationModal";
import { useAuth } from "@/hooks/useAuth";
import { useToast } from "@/hooks/use-toast";

export default function CallActive() {
  const { user } = useAuth();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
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
  const [outputMode, setOutputMode] = useState<'speaker' | 'handset'>('handset');
  const [audioOutputs, setAudioOutputs] = useState<MediaDeviceInfo[]>([]);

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

  // Initialize real voice call using Daily.co
  const initializeAudio = async () => {
    try {
      console.log('Initializing real voice call with Daily.co...');
      
      // Create a unique room URL for this consultation
      const roomUrl = `https://dadda.daily.co/${activeCall?.id}`;
      
      // Load Daily.co script if not already loaded
      if (!(window as any).DailyIframe) {
        const script = document.createElement('script');
        script.src = 'https://unpkg.com/@daily-co/daily-js';
        script.onload = () => {
          console.log('Daily.co script loaded');
          setupDailyCall(roomUrl);
        };
        document.head.appendChild(script);
      } else {
        setupDailyCall(roomUrl);
      }
      
    } catch (error) {
      console.error('Failed to initialize voice call:', error);
      setConnectionState('failed');
      alert('Failed to initialize voice call. Please try again.');
    }
  };

  // Set up Daily.co voice call
  const setupDailyCall = async (roomUrl: string) => {
    try {
      const Daily = (window as any).DailyIframe;
      
      // Create Daily call frame (audio-only)
      const callFrame = Daily.createCallObject({
        audioSource: true,
        videoSource: false,
        showLeaveButton: false,
        showFullscreenButton: false
      });
      
      // Store reference for cleanup
      (window as any).dailyCallFrame = callFrame;
      
      // Handle call events
      callFrame.on('joined-meeting', async () => {
        console.log('Joined voice call successfully!');
        setAudioConnected(true);
        setConnectionState('connected');
        
        // Set up audio output devices after joining
        await setupAudioOutputDevices();
        await applyOutputDevice(outputMode);
      });
      
      callFrame.on('participant-joined', (event: any) => {
        console.log('Other party joined the call:', event.participant);
      });
      
      callFrame.on('participant-left', (event: any) => {
        console.log('Other party left the call:', event.participant);
      });
      
      callFrame.on('error', (event: any) => {
        console.error('Daily.co call error:', event);
        setConnectionState('failed');
      });
      
      // Join the room
      await callFrame.join({ 
        url: roomUrl,
        userName: user?.firstName || 'User'
      });
      
      console.log('Attempting to join voice call room:', roomUrl);
      
    } catch (error) {
      console.error('Failed to setup Daily.co call:', error);
      setConnectionState('failed');
      
      // Fallback to local audio test
      console.log('Falling back to local audio test...');
      setupLocalAudioTest();
    }
  };

  // Fallback local audio test
  const setupLocalAudioTest = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true
        } 
      });
      
      localStreamRef.current = stream;
      
      if (localAudioRef.current) {
        localAudioRef.current.srcObject = stream;
        localAudioRef.current.muted = true;
      }
      
      // Create audio feedback with echo cancellation for testing
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = audioContext.createMediaStreamSource(stream);
      const gainNode = audioContext.createGain();
      const destination = audioContext.createMediaStreamDestination();
      
      // Add delay to reduce feedback
      const delay = audioContext.createDelay(0.5);
      delay.delayTime.value = 0.1; // 100ms delay
      
      source.connect(gainNode);
      gainNode.connect(delay);
      delay.connect(destination);
      gainNode.gain.value = 0.6; // Reduce volume to prevent feedback
      
      if (remoteAudioRef.current) {
        remoteAudioRef.current.srcObject = destination.stream;
        remoteAudioRef.current.play().catch(e => console.log('Audio play failed:', e));
      }
      
      setAudioConnected(true);
      setConnectionState('connected');
      console.log('Local audio test active - speak to hear your voice');
      
      // Set up audio output devices
      await setupAudioOutputDevices();
      
    } catch (error) {
      console.error('Failed to setup local audio test:', error);
      setConnectionState('failed');
    }
  };

  // Set up audio output device management
  const setupAudioOutputDevices = async () => {
    try {
      const devices = await navigator.mediaDevices.enumerateDevices();
      const audioOutputs = devices.filter(device => device.kind === 'audiooutput');
      setAudioOutputs(audioOutputs);
      console.log('Available audio outputs:', audioOutputs.length);
      
      // Listen for device changes (only add listener once)
      if (!navigator.mediaDevices.ondevicechange) {
        navigator.mediaDevices.addEventListener('devicechange', () => {
          console.log('Audio devices changed, re-enumerating...');
          setupAudioOutputDevices();
        });
      }
    } catch (error) {
      console.log('Could not enumerate audio devices:', error);
    }
  };

  // Apply output device based on mode
  const applyOutputDevice = async (mode: 'speaker' | 'handset') => {
    try {
      // Start with sensible defaults
      let targetDeviceId = mode === 'speaker' ? 'default' : 'communications';
      
      // Override with specific device if available
      if (audioOutputs.length > 0) {
        if (mode === 'speaker') {
          // Look for speaker devices
          const speakerDevice = audioOutputs.find(device => 
            device.label.toLowerCase().includes('speaker') ||
            device.label.toLowerCase().includes('monitor') ||
            device.label.toLowerCase().includes('tv')
          );
          targetDeviceId = speakerDevice?.deviceId || 'default';
        } else {
          // Look for headphone/headset devices
          const headsetDevice = audioOutputs.find(device => 
            device.label.toLowerCase().includes('headphone') ||
            device.label.toLowerCase().includes('headset') ||
            device.label.toLowerCase().includes('earbuds') ||
            device.label.toLowerCase().includes('airpods') ||
            device.label.toLowerCase().includes('bluetooth')
          );
          targetDeviceId = headsetDevice?.deviceId || 'communications';
        }
      }
      
      // Try Daily.co first (correct API usage)
      const dailyCall = (window as any).dailyCallFrame;
      if (dailyCall && typeof dailyCall.setOutputDevice === 'function') {
        await dailyCall.setOutputDevice({ speakerDeviceId: targetDeviceId });
        console.log(`Daily.co output set to ${mode} mode:`, targetDeviceId);
      }
      // For Daily without setOutputDevice, just inform user
      else if (dailyCall) {
        console.log('Daily.co active but output device switching not supported');
        toast({
          title: "Audio Output",
          description: `${mode === 'speaker' ? 'Speaker' : 'Handset'} mode selected. Use your device's system audio controls for output switching.`,
        });
        return;
      }
      // Fallback to direct audio element (local audio test)
      else if (remoteAudioRef.current && 'setSinkId' in remoteAudioRef.current) {
        await (remoteAudioRef.current as any).setSinkId(targetDeviceId);
        await remoteAudioRef.current.play().catch(e => console.log('Audio play failed:', e));
        console.log(`Audio output set to ${mode} mode:`, targetDeviceId);
      } else {
        console.log('Output device selection not supported on this browser');
        toast({
          title: "Audio Output",
          description: `${mode === 'speaker' ? 'Speaker' : 'Handset'} mode selected. Use your device's audio controls if needed.`,
        });
        return;
      }
      
      toast({
        title: "Audio Output",
        description: `Switched to ${mode === 'speaker' ? 'Speaker' : 'Handset'} mode`,
      });
      
    } catch (error) {
      console.error('Failed to set output device:', error);
      toast({
        title: "Audio Output",
        description: `${mode === 'speaker' ? 'Speaker' : 'Handset'} mode selected`,
      });
    }
  };

  // Toggle between speaker and handset mode
  const toggleOutputMode = async () => {
    const newMode = outputMode === 'speaker' ? 'handset' : 'speaker';
    setOutputMode(newMode);
    await applyOutputDevice(newMode);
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
    // Clean up Daily.co call
    const dailyCall = (window as any).dailyCallFrame;
    if (dailyCall) {
      dailyCall.leave();
      dailyCall.destroy();
      (window as any).dailyCallFrame = null;
    }
    
    // Clean up local streams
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
    const dailyCall = (window as any).dailyCallFrame;
    if (dailyCall) {
      // Use Daily.co mute/unmute
      dailyCall.setLocalAudio(!isMuted);
      setIsMuted(!isMuted);
      console.log(`Microphone ${!isMuted ? 'muted' : 'unmuted'}`);
    } else if (localStreamRef.current) {
      // Fallback for local audio test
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
                onClick={() => setLocation(user?.accountType === 'professional' ? "/dashboard/professional" : "/dashboard/user")} 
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
                    {activeCall.professional?.user?.firstName?.[0] || 'P'}{activeCall.professional?.user?.lastName?.[0] || 'R'}
                  </div>
                  <div className="absolute -bottom-1 -right-1 bg-green-500 w-6 h-6 rounded-full border-2 border-white">
                    <Phone className="w-3 h-3 text-white m-0.5" />
                  </div>
                </div>
                
                <h2 className="text-xl font-semibold mb-1">
                  {activeCall.professional?.user?.firstName || 'Professional'} {activeCall.professional?.user?.lastName || ''}
                </h2>
                <p className="text-sm text-muted-foreground mb-2">
                  {activeCall.professional?.profession || 'Professional'}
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
                <div className="text-xs text-muted-foreground mt-1" data-testid="text-output-mode-status">
                  Output: {outputMode === 'speaker' ? 'Speaker' : 'Handset'}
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
                  onClick={toggleOutputMode}
                  variant={outputMode === 'speaker' ? "default" : "outline"}
                  size="lg"
                  className="w-16 h-16 rounded-full"
                  data-testid="button-output-mode-toggle"
                  title={outputMode === 'speaker' ? 'Switch to Handset' : 'Switch to Speaker'}
                  aria-pressed={outputMode === 'speaker'}
                >
                  {outputMode === 'speaker' ? <Volume2 className="w-6 h-6" /> : <PhoneCall className="w-6 h-6" />}
                </Button>
                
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