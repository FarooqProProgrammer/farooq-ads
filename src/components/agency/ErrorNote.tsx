import { Alert, AlertDescription } from '@/components/ui/alert';
import { ApiError } from '@/lib/api-client';

export const errorText = (error: unknown) => (error instanceof ApiError ? error.message : 'Something went wrong. Please try again.');

export function ErrorNote({ message }: { message: string | null }) {
  if (!message) return null;
  return (
    <Alert variant="destructive" className="print:hidden">
      <AlertDescription>{message}</AlertDescription>
    </Alert>
  );
}
