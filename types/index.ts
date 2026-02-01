export type MessageRole = "user" | "assistant";

export interface User {
  id: string;
  email: string;
  created_at: string;
}

export interface Conversation {
  id: string;
  user_id: string;
  created_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: MessageRole;
  content: string;
  created_at: string;
}

export interface UserProfile {
  user_id: string;
  tone: string | null;
  preferences: Record<string, unknown>;
  display_name: string | null;
}

export interface Memory {
  id: string;
  user_id: string;
  summary: string;
  embedding: number[] | null;
  confidence: number;
  created_at: string;
}

export interface Subscription {
  user_id: string;
  stripe_customer_id: string | null;
  plan: string;
  status: string;
}

export interface SubscriptionDetails extends Subscription {
  stripe_subscription_id: string | null;
  current_period_end: string | null;
  cancel_at_period_end: boolean;
  isPaid: boolean;
}
