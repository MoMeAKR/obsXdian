// src/utils/notice.ts
export function showNotice(message: string): void {
  // TEMP: replace with real toast/snackbar UI later
  console.info('[Notice]', message);
  // Removed blocking browser alert:
  // window.alert(message);
}