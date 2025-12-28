// Replace window.storage calls with:
await window.electronAPI.storage.get(key);
await window.electronAPI.storage.set(key, value);
await window.electronAPI.storage.delete(key);

// Add voice recognition:
const recognition = new window.SpeechRecognition();
recognition.continuous = true;
recognition.interimResults = true;
recognition.lang = 'en-US'; // or 'tl-PH' for Tagalog

recognition.onresult = (event) => {
  const transcript = event.results[event.results.length - 1][0].transcript;
  setUserInput(transcript);
};

recognition.start();

// Add text-to-speech:
await window.electronAPI.speak(responseText);

// Execute system commands:
await window.electronAPI.openApp('chrome');
await window.electronAPI.closeApp('notepad');