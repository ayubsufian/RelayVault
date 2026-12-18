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
  sectionIds?: string[];
  sectionCount?: number;
  attachmentCount?: number;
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
  sections?: RedeemedPacketSection[];
  attachments?: RedeemedPacketAttachment[];
  expiresAt: string;
  viewedAt: string;
}

export interface RedeemedPacketSection {
  category: string;
  title: string;
  content: string;
  sectionId: string;
}

export interface RedeemedPacketAttachment {
  id: string;
  name: string;
  contentType: 'application/pdf' | 'image/png' | 'image/jpeg';
  size: number;
  downloadToken: string;
  sectionId: string;
}

export type SafetyCheckInStatus = 'setup' | 'active' | 'grace' | 'released' | 'paused';

export interface SafetyContact {
  id: string;
  email: string;
  confirmedAt: string | null;
  createdAt: string;
}

export interface SafetyAttachment {
  id: string;
  name: string;
  contentType: 'application/pdf' | 'image/png' | 'image/jpeg';
  size: number;
}

export interface SafetyCheckIn {
  id: string;
  cadence: 'daily' | 'weekly';
  dayOfWeek: number | null;
  checkInTime: string;
  timeZone: string;
  gracePeriodHours: number;
  reminderIntervalHours: number;
  instructionsTitle: string;
  instructions: string;
  attachmentCount: number;
  attachmentBytes: number;
  attachments: SafetyAttachment[];
  contacts: SafetyContact[];
  status: SafetyCheckInStatus;
  nextCheckInAt: string | null;
  graceEndsAt: string | null;
  nextReminderAt: string | null;
  reminderCount: number;
  lastCheckedInAt: string | null;
  pausedAt: string | null;
  resumeAt: string | null;
  releasedAt: string | null;
  releaseLinksExpireAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SafetyRelease {
  ownerName: string | null;
  title: string;
  instructions: string;
  attachments: SafetyAttachment[];
  expiresAt: string;
}
