export type NewsSendResult = {
  sent?: boolean
  reason?: string
  messageId?: unknown
} | null | undefined

export function newsDeliveryOutcome(sendResult: NewsSendResult) {
  return {
    status: sendResult?.reason === 'email_suppressed'
      ? 'suppressed'
      : sendResult?.sent
        ? 'sent'
        : 'queued',
    messageId: typeof sendResult?.messageId === 'string' ? sendResult.messageId : null,
  }
}
