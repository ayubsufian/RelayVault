export interface User {
  id: string;
  email: string;
  name: string | null;
  profilePictureVersion?: string | null;
}

export type HandoffStatus = 'draft' | 'active' | 'viewed' | 'expired' | 'revoked';

export interface Handoff {
  id: string;
  title: string;
  recipientEmails: string[];
  maxOpenCount?: number;
  openedRecipients?: OpenedRecipient[];
  expiresAt: string;
  status: HandoffStatus;
  viewedAt: string | null;
  viewedRecipientIndex: number | null;
  recipientTrackingEnabled: boolean;
  sharedAt: string | null;
  revokedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OpenedRecipient {
  recipientIndex: number | null;
  openedAt: string;
}

export type DeliveryStatus = 'pending' | 'processing' | 'sent' | 'failed';

export interface RecipientDelivery {
  recipientEmail: string;
  recipientIndex: number;
  status: DeliveryStatus;
  attempts: number;
  nextAttemptAt: string | null;
  sentAt: string | null;
  completedAt: string | null;
  lastError: string | null;
  providerMessageId: string | null;
}

export interface ApiErrorBody {
  error?: {
    code?: string;
    message?: string;
    requestId?: string;
  };
}

export interface RedeemedHandoff {
  title: string;
  instructions: string;
  expiresAt: string;
  viewedAt: string;
}
