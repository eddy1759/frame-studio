/**
 * Maps raw backend validation errors to user-friendly messages for the upload flow.
 * 
 * Specifically targets the legacy regex validation error for albumShortCode:
 * "albumShortCode must match /^[1-9A-HJ-NP-Za-km-z]{8}$/ regular expression"
 */
export function mapUploadError(message: string, albumShortCode?: string): string {
  if (!albumShortCode) return message;

  // Narrowly detect the legacy regex error for albumShortCode
  const isLegacyRegexError = 
    message.includes("albumShortCode") && 
    (message.includes("regular expression") || message.includes("/^[1-9A-HJ-NP-Za-km-z]{8}$/"));

  if (isLegacyRegexError) {
    return "We couldn’t start this album upload because the album code format isn’t supported by the upload service yet.";
  }

  return message;
}
