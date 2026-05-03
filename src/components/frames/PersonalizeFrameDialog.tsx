"use client";

import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogBody } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { framesApi, Frame } from "@/lib/api/frames";
import { toast } from "sonner";
import { Type } from "lucide-react";

interface PersonalizeFrameDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  frame: Frame;
  onPersonalized: (newFrame: Frame) => void;
}

export function PersonalizeFrameDialog({ open, onOpenChange, frame, onPersonalized }: PersonalizeFrameDialogProps) {
  const [customTitle, setCustomTitle] = useState(frame.metadata?.personalization?.customTitle || frame.metadata?.titleConfig?.text || "");
  const [loading, setLoading] = useState(false);

  const handlePersonalize = async () => {
    if (!customTitle.trim()) {
      toast.error("Please enter a title");
      return;
    }

    try {
      setLoading(true);
      const newFrame = await framesApi.customize(frame.id, { customTitle });
      toast.success("Frame personalized successfully");
      onPersonalized(newFrame);
      onOpenChange(false);
    } catch (error) {
      console.error("Failed to personalize frame:", error);
      toast.error("Failed to personalize frame");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Type className="h-5 w-5" />
            Personalize Frame
          </DialogTitle>
        </DialogHeader>
        <DialogBody className="space-y-4 pt-4">
          <div className="space-y-2">
            <Input
              id="customTitle"
              label="Custom Title"
              placeholder="Enter your custom text..."
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              autoFocus
            />
            <p className="text-[10px] text-muted-foreground">
              This will create a private version of the "{frame.name}" frame with your custom text.
            </p>
          </div>
        </DialogBody>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button onClick={handlePersonalize} loading={loading} disabled={loading || !customTitle.trim()}>
            Personalize
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
