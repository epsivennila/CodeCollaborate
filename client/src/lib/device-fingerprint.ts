// Generate a unique device/browser fingerprint
export function generateDeviceFingerprint(): string {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  
  let fingerprint = '';
  
  // Browser and system info
  fingerprint += navigator.userAgent;
  fingerprint += navigator.language;
  fingerprint += screen.colorDepth;
  fingerprint += screen.width + 'x' + screen.height;
  fingerprint += screen.availWidth + 'x' + screen.availHeight;
  fingerprint += new Date().getTimezoneOffset();
  fingerprint += navigator.hardwareConcurrency || 0;
  fingerprint += (navigator as any).deviceMemory || 0;
  
  // Canvas fingerprinting
  if (ctx) {
    ctx.textBaseline = 'top';
    ctx.font = '14px Arial';
    ctx.fillStyle = '#f60';
    ctx.fillRect(125, 1, 62, 20);
    ctx.fillStyle = '#069';
    ctx.fillText('CodeCollab', 2, 15);
    fingerprint += canvas.toDataURL();
  }
  
  // Generate a hash from the fingerprint string
  return hashCode(fingerprint).toString();
}

// Simple hash function
function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32-bit integer
  }
  return Math.abs(hash);
}

// Store device ID in localStorage (shared across tabs)
export function getStoredDeviceId(): string | null {
  return localStorage.getItem('deviceId');
}

export function setStoredDeviceId(deviceId: string): void {
  localStorage.setItem('deviceId', deviceId);
}

export function getOrCreateDeviceId(): string {
  let deviceId = getStoredDeviceId();
  if (!deviceId) {
    deviceId = generateDeviceFingerprint();
    setStoredDeviceId(deviceId);
  }
  return deviceId;
}
