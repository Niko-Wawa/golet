/**
 * MANAGE APPLICATIONS DIALOG
 * 
 * PURPOSE: Modal dialog for managing applications for a listing
 * 
 * PERSONAL IMPLEMENTATION:
 * - I created this to avoid navigation issues with Capacitor/Android
 * - Wraps ApplicationManagement component in a modal dialog
 * - Prevents hydration error #418 by avoiding page navigation
 * - Similar pattern to EditListingDialog
 */

'use client';

import { Dialog, DialogContent } from '@/components/ui/dialog';
import ApplicationManagement from '@/components/ApplicationManagement';

interface ManageApplicationsDialogProps {
  listing: any;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ManageApplicationsDialog({ listing, open, onOpenChange }: ManageApplicationsDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-[95vw] w-full max-h-[95vh] p-0 flex flex-col">
        <div className="flex-1 overflow-y-auto">
          <ApplicationManagement listing={listing} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
