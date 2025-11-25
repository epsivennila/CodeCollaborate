import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Check, Copy } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface SessionURLPopupProps {
  session: {
    id: string;
    shortUrl: string;
  };
  onClose: () => void;
  onJoinSession: () => void;
}

export default function SessionURLPopup({ session, onClose, onJoinSession }: SessionURLPopupProps) {
  const [copied, setCopied] = useState(false);
  const { toast } = useToast();

  const fullUrl = `${window.location.origin}/session/${session.shortUrl}`;

  const copyToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
      setCopied(true);
      toast({ title: "URL copied to clipboard!" });
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      toast({ 
        title: "Failed to copy URL", 
        description: "Please copy the URL manually",
        variant: "destructive" 
      });
    }
  };

  return (
    <Dialog open={true} onOpenChange={onClose}>
      <DialogContent className="max-w-md">
        <DialogTitle className="sr-only">Session Created</DialogTitle>
        <div className="text-center">
          <div className="w-16 h-16 bg-success/10 rounded-full flex items-center justify-center mx-auto mb-6">
            <Check className="text-success text-2xl" />
          </div>
          
          <h3 className="text-2xl font-bold text-gray-900 mb-4">Session Created!</h3>
          <p className="text-gray-600 mb-6">
            Share this link with your students to join the session.
          </p>
          
          <div className="bg-gray-50 rounded-xl p-4 mb-6">
            <div className="flex items-center justify-between">
              <span className="text-primary font-mono text-sm font-medium flex-1 text-left">
                {fullUrl}
              </span>
              <Button
                variant="ghost"
                size="icon"
                onClick={copyToClipboard}
                className="ml-2 text-primary hover:text-primary/80"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>
          </div>

          <div className="text-center mb-6">
            <Badge variant="secondary" className="bg-primary/10 text-primary">
              Session ID: {session.shortUrl}
            </Badge>
          </div>

          <div className="flex space-x-3">
            <Button 
              variant="outline"
              onClick={onClose}
              className="flex-1"
            >
              Close
            </Button>
            <Button 
              onClick={onJoinSession}
              className="flex-1 bg-primary hover:bg-primary/90"
            >
              Join Session
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}