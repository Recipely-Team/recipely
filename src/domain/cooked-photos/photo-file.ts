/** A picture on the device, ready to be sent. */
export interface PhotoFile {
  readonly uri: string;
  readonly fileName: string;
  readonly mimeType: string;
}
