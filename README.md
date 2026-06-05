# Ramudu Sita Multiplayer Game

A modern multiplayer card game platform inspired by the Ramayana, featuring real-time multiplayer, guild systems, and cross-platform support.

## 🎮 Features

### Game Mechanics
- **Mythological Roles**: Play as Rama, Sita, Lakshmana, Hanuman, Bharata, or Ravana
- **Strategic Deduction**: Hidden identity game where Rama must find Sita
- **Bot Players**: Play solo with intelligent AI opponents
- **Scoring System**: Dynamic point allocation based on role performance
- **Multiple Game Phases**: Setup → Handover → Deduction → Result → Summary

### Guild System
- **Guild Creation**: Form and manage your own guild with custom branding
- **Member Management**: Roles include Owner, Admin, and Member with hierarchy controls
- **Real-time Chat**: In-guild communication system
- **Match Lobbies**: Different match types (Internal, Team vs Team, Friendly, Ranked, Tournament)
- **Leaderboards**: Global and guild-specific rankings

### Platform Support
- **Web Application**: Full-featured desktop browser experience
- **Mobile App**: Native Android application via Capacitor
- **Responsive Design**: Adaptive layouts for different screen sizes
- **Cross-Platform**: Consistent experience across devices

### Technical Features
- **Real-time Multiplayer**: Firebase-powered live gaming
- **Authentication**: Anonymous and Google OAuth support
- **Cloud Database**: Firestore for player profiles, stats, and game history
- **Audio Engine**: Custom sound effects for immersive gameplay
- **Modern UI**: Glassmorphism design with smooth animations

## 🛠️ Technology Stack

### Frontend
- **React 19.0.1**: UI framework
- **TypeScript 5.8.2**: Type-safe development
- **Vite 6.2.3**: Build tool and dev server
- **Tailwind CSS 4.1.14**: Utility-first styling
- **Motion 12.23.24**: Animation library
- **Lucide React**: Icon library

### Mobile
- **Capacitor 8.4.0**: Cross-platform mobile framework
- **Android Native**: Native Android application support

### Backend
- **Firebase 12.14.0**: Backend-as-a-Service
  - Firestore: Real-time database
  - Authentication: User management
- **Express 4.21.2**: Server framework
- **Google GenAI 2.4.0**: AI integration

### Development Tools
- **tsx 4.21.0**: TypeScript execution
- **Autoprefixer 10.4.21**: CSS post-processing
- **ESBuild 0.25.0**: Fast JavaScript bundler

## 📦 Installation

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- Firebase account (for production deployment)

### Setup Instructions

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ramudu-sita-multiplayer-game
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Environment Configuration**
   
   The `.env` file already exists with placeholder values. Edit it and replace with your actual credentials:
   ```env
   GEMINI_API_KEY="your_actual_gemini_api_key"
   APP_URL="your_actual_app_url"
   ```

4. **Firebase Configuration**
   - Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
   - Enable Authentication (Anonymous and Google providers)
   - Create Firestore database
   - Add your Firebase config to `firebase-applet-config.json`

5. **Run Development Server**
   ```bash
   npm run dev
   ```
   The app will be available at `http://localhost:3000`

## 🚀 Available Scripts

- `npm run dev` - Start development server on port 3000
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run TypeScript type checking
- `npm run clean` - Clean build artifacts

## 📱 Mobile Build

### Android
```bash
# Build the web app first
npm run build

# Sync with Android
npx cap sync android

# Open Android Studio
npx cap open android
```

## 🎯 Game Rules

### Objective
- **Rama** must identify which player holds the **Sita** card
- **Sita** must remain hidden from Rama
- Other roles have their own point values and strategic importance

### Scoring
- **Rama**: 1000 points if correct, 0 if wrong
- **Sita**: 1000 points if hidden, 0 if discovered
- **Hanuman**: 900 points (protector role)
- **Lakshmana**: 800 points (brother role)
- **Bharata**: 700 points (noble king role)
- **Ravana**: 300 points (adversary role)

### Game Flow
1. **Setup**: Players join and roles are assigned
2. **Handover**: Cards are secretly passed between players
3. **Deduction**: Rama guesses who holds the Sita card
4. **Result**: Scores are calculated based on correctness
5. **Summary**: Final standings and round statistics

## 👥 Guild System

### Creating a Guild
- Navigate to the Guild dashboard
- Click "Create Guild"
- Set name, tag, description, and privacy settings
- Invite members via guild code

### Match Types
- **Internal**: Practice matches within guild
- **Team vs Team**: Competitive inter-guild matches
- **Friendly**: Casual matches without ranking impact
- **Ranked**: Competitive matches affecting guild rank
- **Tournament**: Organized bracket-style competitions

## 🔧 Firebase Structure

### Collections
- `players` - User profiles and statistics
- `guilds` - Guild configurations and metadata
- `guilds/{guildId}/members` - Guild member rosters
- `guilds/{guildId}/chats` - Guild chat messages
- `guilds/{guildId}/requests` - Join requests
- `matches` - Match history and results

### Security Rules
Configure Firestore rules in `firestore.rules` for proper access control.

## 🎨 UI/UX Features

- **Glassmorphism Design**: Modern translucent UI elements
- **Responsive Layouts**: Desktop and mobile-optimized interfaces
- **Smooth Animations**: Motion-powered transitions
- **Dark Theme**: Space-inspired color scheme
- **Accessibility**: High contrast and readable typography
- **Sound Effects**: Immersive audio feedback

## 📊 Player Statistics

- **Points**: Cumulative scoring across all matches
- **Games Played**: Total matches participated
- **Wins**: Successful match completions
- **Level**: Progressive ranking system
- **Trophies**: Achievement-based rewards

## 🐛 Troubleshooting

### Firebase Connection Issues
- Verify Firebase configuration in `firebase-applet-config.json`
- Check Firestore database rules
- Ensure Authentication providers are enabled

### Build Errors
- Clear node_modules: `npm run clean`
- Reinstall dependencies: `rm -rf node_modules && npm install`
- Check TypeScript errors: `npm run lint`

### Mobile Build Issues
- Ensure Android SDK is properly installed
- Check Capacitor configuration in `capacitor.config.ts`
- Verify Java JDK version compatibility

## 📄 License

SPDX-License-Identifier: Apache-2.0

## 🤝 Contributing

Contributions are welcome! Please follow these guidelines:
- Fork the repository
- Create a feature branch
- Commit your changes
- Push to the branch
- Create a Pull Request

## 🔮 Roadmap

- [ ] iOS mobile support
- [ ] Additional game modes
- [ ] Enhanced AI opponents
- [ ] Tournament system
- [ ] Voice chat integration
- [ ] Spectator mode
- [ ] Advanced analytics dashboard
