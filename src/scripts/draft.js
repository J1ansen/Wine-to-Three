// Keep the guest's text in the body, never in the recipient or subject headers.
export function emailDraft(recipient, fields) {
  const first = String(fields.get('firstName') || '').trim()
  const message = String(fields.get('message')).trim().replace(/\r?\n/g, '\r\n')
  const contact = [first, 'Reply to: ' + fields.get('email')].filter(Boolean).join('\r\n')
  const subject = encodeURIComponent('Wine to Three — ' + fields.get('subject'))
  const body = encodeURIComponent(message + '\r\n\r\n' + contact)
  return 'mailto:' + recipient + '?subject=' + subject + '&body=' + body
}
