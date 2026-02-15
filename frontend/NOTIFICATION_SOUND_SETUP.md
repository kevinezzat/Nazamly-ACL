# Notification Sound Setup

## Overview
The Event Group Chat feature includes an optional notification sound that plays when new messages arrive while the chat window is closed.

## Implementation Details

### Audio Element Reference
The `ChatWindow.jsx` component includes an audio element:
```jsx
<audio id="chat-notification-sound" src="/notification.mp3" preload="auto" />
```

### Sound Playback
The sound is triggered in `EventChatFeature.jsx` when a new message arrives and the chat is closed:
```jsx
if (!isOpen) {
  const audio = document.getElementById('chat-notification-sound');
  if (audio) {
    audio.volume = 0.5;
    audio.play().catch(() => {
      // Autoplay may be blocked - ignore
    });
  }
}
```

## Adding the Notification Sound

### Option 1: Use a Free Sound (Recommended)
1. Download a subtle notification sound from:
   - [Freesound.org](https://freesound.org/)
   - [Zapsplat](https://www.zapsplat.com/)
   - [Notification Sounds](https://notificationsounds.com/)

2. Recommended characteristics:
   - Duration: 0.5-1 second
   - Format: MP3 (best browser compatibility)
   - Style: Subtle, professional (ding, chime, or soft pop)
   - Volume: Pre-normalized to avoid being too loud

3. Save the file as `notification.mp3` in `frontend/public/` directory

### Option 2: Create Custom Sound
Use tools like:
- Audacity (free, open-source)
- GarageBand (macOS)
- Online tone generators

### Option 3: Disable Sound
If you prefer no notification sound, simply:
1. Remove the audio element from `ChatWindow.jsx`, OR
2. Don't add any audio file (the code will gracefully handle the missing file)

## Testing
1. Open an event details modal
2. Open the chat window
3. Send a message from another user/device
4. Close the chat window
5. Send another message - you should hear the notification sound

## Browser Autoplay Policy
Modern browsers may block autoplay sounds. The implementation handles this gracefully:
- Sound will only play if user has interacted with the page
- If blocked, no error is thrown (fails silently)
- Volume is set to 0.5 (50%) to avoid being jarring

## Future Enhancements
- User preference to enable/disable sound
- Multiple sound options
- Visual-only notifications for accessibility
- Browser Notification API integration (requires user permission)
