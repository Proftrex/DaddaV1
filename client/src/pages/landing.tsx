import { Button } from "@/components/ui/button";

export default function Landing() {
  return (
    <div className="mobile-container">
      <div className="bg-gradient-to-br from-primary to-secondary min-h-screen flex flex-col">
        {/* Header */}
        <div className="flex-1 flex flex-col justify-center items-center px-6 text-center">
          {/* Logo placeholder */}
          <div className="w-20 h-20 bg-white rounded-3xl flex items-center justify-center mb-8 shadow-lg" data-testid="logo">
            <span className="text-2xl font-bold text-primary">D</span>
          </div>
          
          <h1 className="text-4xl font-bold text-white mb-4" data-testid="title">Dadda</h1>
          <p className="text-lg text-white/90 mb-8 max-w-sm" data-testid="subtitle">Connect with professionals instantly. Get answers in real-time.</p>
          
          {/* Features */}
          <div className="space-y-4 mb-12">
            <div className="flex items-center text-white/90">
              <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center mr-3">
                <span className="text-sm">✓</span>
              </div>
              <span>Real-time professional consultations</span>
            </div>
            <div className="flex items-center text-white/90">
              <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center mr-3">
                <span className="text-sm">✓</span>
              </div>
              <span>Verified professionals</span>
            </div>
            <div className="flex items-center text-white/90">
              <div className="w-6 h-6 bg-white/20 rounded-full flex items-center justify-center mr-3">
                <span className="text-sm">✓</span>
              </div>
              <span>Secure payments</span>
            </div>
          </div>
        </div>
        
        {/* Bottom Actions */}
        <div className="p-6 space-y-3">
          <Button 
            onClick={() => window.location.href = "/api/login"} 
            className="w-full bg-white text-primary py-4 rounded-xl font-semibold shadow-lg hover:bg-white/90"
            data-testid="button-get-started"
          >
            Get Started
          </Button>
          <Button 
            variant="outline"
            onClick={() => window.location.href = "/register"} 
            className="w-full border-2 border-white text-white py-4 rounded-xl font-semibold bg-transparent hover:bg-white/10"
            data-testid="button-create-account"
          >
            Create Account
          </Button>
        </div>
      </div>
    </div>
  );
}
