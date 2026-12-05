/** Browser voice: the fallback when Sarvam is not configured or unreachable. Resolves when done. */
export function speak(text: string, pitch = 1): Promise<void> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return Promise.resolve();
  const u = new SpeechSynthesisUtterance(text);
  const voice = window.speechSynthesis.getVoices().find((v) => v.lang === "en-IN");
  if (voice) u.voice = voice;
  u.lang = "en-IN";
  u.pitch = pitch;
  window.speechSynthesis.cancel();
  return new Promise((resolve) => {
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
}

export function stopSpeaking(): void {
  if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}
