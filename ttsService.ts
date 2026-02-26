
export const speakText = (
  text: string, 
  rate: number = 1.0, 
  voiceURI?: string | null,
  onBoundary?: (charIndex: number) => void,
  onEnd?: () => void
) => {
  if (!('speechSynthesis' in window)) {
    console.warn("TTS not supported");
    return;
  }

  // Cancel any ongoing speech
  window.speechSynthesis.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ja-JP';
  utterance.rate = rate;

  if (voiceURI) {
    const voices = window.speechSynthesis.getVoices();
    const selectedVoice = voices.find(v => v.voiceURI === voiceURI);
    if (selectedVoice) {
      utterance.voice = selectedVoice;
    }
  }

  if (onBoundary) {
    utterance.onboundary = (event) => {
      // event.charIndex is the index of the character being spoken
      onBoundary(event.charIndex);
    };
  }

  if (onEnd) {
    utterance.onend = () => {
      onEnd();
    };
  }

  window.speechSynthesis.speak(utterance);
};

export const cancelSpeech = () => {
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
};

export const getJapaneseVoices = (): SpeechSynthesisVoice[] => {
  if (!('speechSynthesis' in window)) return [];
  return window.speechSynthesis.getVoices().filter(v => v.lang.includes('ja'));
};
