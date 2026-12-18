import { useEffect } from 'react';
import { echo } from '../lib/echo';
import { useToast } from '../contexts/ToastContext';

export default function RealtimeWatcher() {
  const toast = useToast();

  useEffect(() => {
    const ch = echo.private('admin.alerts');
    ch.listen('.UnassignedOrder', (e: any) => {
      toast.push(
        'error',
        `⚠️ Order #${e.order_number ?? e.order_id} unassigned for ${e.minutes ?? '?'} min`,
      );
    });
    return () => { echo.leave('admin.alerts'); };
  }, [toast]);

  return null;
}