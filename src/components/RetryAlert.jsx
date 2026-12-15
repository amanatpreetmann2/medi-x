import { AlertCircle } from "lucide-react";

export default function RetryAlert({ message, onRetry, style }) {
  if (!message) return null;

  return (
    <div className="error-banner retry-alert" style={style} role="alert">
      <AlertCircle size={18} style={{ flexShrink: 0 }} aria-hidden="true" />
      <span style={{ flex: 1 }}>{message}</span>
      <button type="button" className="error-retry-button" onClick={onRetry}>
        Try again
      </button>
    </div>
  );
}
