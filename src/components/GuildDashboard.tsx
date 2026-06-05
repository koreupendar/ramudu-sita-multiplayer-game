/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Users, Trophy, Award, MessageSquare, Send, ShieldAlert, Heart, Crown, 
  ChevronRight, Sparkles, Plus, Search, HelpCircle, UserPlus, UserMinus, 
  Settings, RotateCcw, AlertTriangle, Key, Globe, Lock, Shield, Volume2, 
  Compass, Map, Terminal, CheckCircle2, UserCheck, Edit2
} from 'lucide-react';
import { GuildConfig, GuildMember, GuildChat, GuildMatchLobby, GuildJoinRequest, GuildMatchType, GuildRole } from '../types';
import { audio } from './AudioEngine';

// Firebase Integrations
import { signInAnonymously, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { 
  collection, doc, setDoc, getDoc, getDocs, updateDoc, deleteDoc, 
  onSnapshot, query, where, orderBy, limit, getDocFromServer
} from 'firebase/firestore';
import { db, auth, OperationType, handleFirestoreError } from '../firebase';

// Default mock initial state supporting multi-guild database records
const INITIAL_GUILD: GuildConfig = {
  id: 'g_0',
  name: 'Ayodhya Warriors',
  tag: 'AYOD',
  logo: '🦁',
  description: 'Dharmic warriors united. Pure mental focus and deduction. Ramudu Sita world champions!',
  code: 'GK881F',
  isPublic: false,
  maxMembers: 15,
  points: 2450,
  totalWins: 42,
  matchesPlayed: 60,
  rank: 14,
  winRate: 70
};

const DEFAULT_MEMBERS: GuildMember[] = [
  { id: 'usr_owner', name: 'RamaDev', role: 'OWNER', isOnline: true, joinedAt: '2026-01-10', level: 42, trophies: 850 },
  { id: 'usr_admin', name: 'Lakshmana_Pro', role: 'ADMIN', isOnline: true, joinedAt: '2026-02-15', level: 38, trophies: 710 },
  { id: 'usr_mem1', name: 'Hanuman_Doot', role: 'MEMBER', isOnline: true, joinedAt: '2026-03-01', level: 35, trophies: 640 },
  { id: 'usr_mem2', name: 'Sita_Saviour', role: 'MEMBER', isOnline: false, joinedAt: '2026-03-05', level: 31, trophies: 550 },
  { id: 'usr_mem3', name: 'Sugriva_King', role: 'MEMBER', isOnline: false, joinedAt: '2026-04-02', level: 29, trophies: 410 }
];

const PRESET_GUILDS: GuildConfig[] = [
  { id: 'g_0', name: 'Ayodhya Warriors', tag: 'AYOD', logo: '🦁', description: 'Dharmic warriors united. Pure mental focus.', code: 'GK881F', isPublic: false, maxMembers: 15, points: 2450, totalWins: 42, matchesPlayed: 60, rank: 14, winRate: 70 },
  { id: 'g_1', name: 'Lanka Emperor Deck', tag: 'LANKA', logo: '🔥', description: 'Commanding over the board with unyielding precision.', code: 'RAV10G', isPublic: true, maxMembers: 20, points: 5120, totalWins: 89, matchesPlayed: 120, rank: 3, winRate: 74 },
  { id: 'g_2', name: 'Kishkindha Force', tag: 'KISH', logo: '🐒', description: 'Loyal teammates. Always ready for real-time play.', code: 'VAN99A', isPublic: true, maxMembers: 30, points: 3100, totalWins: 55, matchesPlayed: 92, rank: 8, winRate: 59 },
  { id: 'g_3', name: 'Mithila Royals', tag: 'MITH', logo: '🌸', description: 'Silent wisdom can break any tricky deduction game.', code: 'SIT22Y', isPublic: false, maxMembers: 10, points: 1950, totalWins: 31, matchesPlayed: 45, rank: 21, winRate: 68 }
];

const EMOJI_LIST = ['🔥', '👑', '🦁', '⚔️', '🏹', '🕉️', '🌟', '💖', '👍', '😎', '🎮'];

interface GuildDashboardProps {
  myUsername: string;
  setMyUsername: (val: string) => void;
}

export default function GuildDashboard({ myUsername, setMyUsername }: GuildDashboardProps) {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [authError, setAuthError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [currentGuild, setCurrentGuild] = useState<GuildConfig | null>(INITIAL_GUILD);
  const [members, setMembers] = useState<GuildMember[]>(DEFAULT_MEMBERS);
  const [activeTab, setActiveTab] = useState<'DASHBOARD' | 'CHAT' | 'MEMBERS' | 'LOBBY' | 'LEADERBOARD'>('DASHBOARD');

  // Nickname management inside Guild (for transient interactions)
  const [isEditingName, setIsEditingName] = useState(false);
  const [editNameInput, setEditNameInput] = useState(myUsername);

  // Sync username changes to Firestore members roster when changed in header
  useEffect(() => {
    if (myUsername && currentGuild && currentGuild.id && currentUser) {
      const updateFirebaseMemberName = async () => {
        try {
          const memberRef = doc(db, `guilds/${currentGuild.id}/members`, currentUser.uid);
          await updateDoc(memberRef, { name: myUsername });
        } catch (error) {
          // Silent fallback
        }
      };
      updateFirebaseMemberName();
    }
  }, [myUsername, currentGuild, currentUser]);

  // Input forms
  const [searchCode, setSearchCode] = useState('');
  const [searchedGuildResult, setSearchedGuildResult] = useState<GuildConfig | null>(null);
  const [hasRequestedToJoin, setHasRequestedToJoin] = useState(false);

  // Dashboard active team switcher states
  const [dashboardSearchQuery, setDashboardSearchQuery] = useState('');
  const [dashboardSelectResult, setDashboardSelectResult] = useState<GuildConfig | null>(null);
  const [dashboardJoinSuccess, setDashboardJoinSuccess] = useState(false);

  // Switch to another guild (leaving active one if necessary)
  const handleSwitchToGuildInDashboard = async (targetGuild: GuildConfig) => {
    if (!targetGuild || !currentUser) return;
    audio.playSuccess();

    if (currentGuild && currentGuild.id !== targetGuild.id) {
      try {
        const systemLeaveMsg: GuildChat = {
          id: `chat_leave_${currentUser.uid}_${Date.now()}`,
          senderName: 'System',
          message: `${myUsername} has departed from the roster to join [${targetGuild.tag}] ${targetGuild.name}.`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          isSystem: true
        };
        // Post leave message first while we are still a member (wrap in safe try-catch)
        try {
          await setDoc(doc(db, `guilds/${currentGuild.id}/chats`, systemLeaveMsg.id), systemLeaveMsg);
        } catch (chatError) {
          console.warn("Could not post system leave message:", chatError);
        }
        
        // Then delete the membership document (wrap in safe try-catch)
        try {
          await deleteDoc(doc(db, `guilds/${currentGuild.id}/members`, currentUser.uid));
        } catch (memberError) {
          console.warn("Could not delete from members directory:", memberError);
        }
      } catch (err) {
        console.error("Error leaving old guild during swap:", err);
      }
    }

    setDashboardJoinSuccess(true);

    if (targetGuild.isPublic) {
      const memberProfile: GuildMember = {
        id: currentUser.uid,
        name: myUsername,
        role: 'MEMBER',
        isOnline: true,
        joinedAt: new Date().toLocaleDateString(),
        level: 42,
        trophies: 850
      };

      const systemJoinMsg: GuildChat = {
        id: `chat_join_${currentUser.uid}_${Date.now()}`,
        senderName: 'System',
        message: `${myUsername} has requested-enlisted into the guild roster! 🦁`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isSystem: true
      };

      try {
        await setDoc(doc(db, `guilds/${targetGuild.id}/members`, currentUser.uid), memberProfile);
        await setDoc(doc(db, `guilds/${targetGuild.id}/chats`, systemJoinMsg.id), systemJoinMsg);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `guilds/${targetGuild.id}/members/${currentUser.uid}`);
      }

      setCurrentGuild(targetGuild);
      setDashboardSearchQuery('');
      setDashboardSelectResult(null);
      setTimeout(() => {
        setDashboardJoinSuccess(false);
      }, 1500);
      setActiveTab('DASHBOARD');
    } else {
      const requestPayload: GuildJoinRequest = {
        id: currentUser.uid,
        name: myUsername || 'Player',
        level: Math.floor(Math.random() * 10) + 20,
        requestedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      try {
        await setDoc(doc(db, `guilds/${targetGuild.id}/requests`, currentUser.uid), requestPayload);
        alert("Enlistment successfully dispatched! Roster owner approval is pending review.");
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `guilds/${targetGuild.id}/requests/${currentUser.uid}`);
      }
      setDashboardJoinSuccess(false);
    }
  };

  // Firestore active guilds list (preset + newly created ones from Firestore)
  const [allGuildsList, setAllGuildsList] = useState<GuildConfig[]>(PRESET_GUILDS);

  // Create Guild Form details
  const [creationName, setCreationName] = useState('');
  const [creationTag, setCreationTag] = useState('');
  const [creationLogo, setCreationLogo] = useState('🦁');
  const [creationDesc, setCreationDesc] = useState('');
  const [creationIsPublic, setCreationIsPublic] = useState(true);
  const [creationMaxLimit, setCreationMaxLimit] = useState(20);

  // Chat parameters
  const [chatMessage, setChatMessage] = useState('');
  const [chatFeed, setChatFeed] = useState<GuildChat[]>([
    { id: 'c1', senderName: 'System', message: 'Welcome to your Guild Sanctuary! Connect, chat and play together.', timestamp: '12:05 PM', isSystem: true },
    { id: 'c2', senderName: 'Lakshmana_Pro', senderRole: 'ADMIN', message: 'Great game we played yesterday! Sita won at the final second.', timestamp: '12:10 PM' },
    { id: 'c3', senderName: 'Hanuman_Doot', senderRole: 'MEMBER', message: 'I am ready for another friendly tournament. Jai Shri Ram! 🙏', timestamp: '12:12 PM' }
  ]);
  const chatEndRef = useRef<HTMLDivElement | null>(null);

  // Target unique ID representing "You" in lists
  const myId = currentUser?.uid || 'usr_owner';

  // Lobby Parameters
  const [lobby, setLobby] = useState<GuildMatchLobby>({
    id: 'lob_303',
    creatorId: 'usr_owner',
    creatorName: 'RamaDev (You)',
    matchType: 'RANKED',
    status: 'PENDING',
    participants: [
      { id: 'usr_owner', name: 'RamaDev (You)', isReady: true },
      { id: 'usr_admin', name: 'Lakshmana_Pro', isReady: false },
      { id: 'usr_mem1', name: 'Hanuman_Doot', isReady: false }
    ]
  });

  // Requests Pending
  const [joinRequests, setJoinRequests] = useState<GuildJoinRequest[]>([
    { id: 'req_1', name: 'Vibhishana_Wise', level: 30, requestedAt: '10 mins ago' },
    { id: 'req_2', name: 'Bharata_Lover', level: 41, requestedAt: '25 mins ago' }
  ]);

  // Achievements preset list
  const teamAchievements = [
    { title: 'First Holy Alliance', desc: 'Settle down or join a Team Guild successfully.', unlocked: true, icon: '🌟' },
    { title: 'Golden Victory Strike', desc: 'Secure 10 team-level match wins.', unlocked: currentGuild ? currentGuild.totalWins >= 10 : false, icon: '🏆' },
    { title: 'Lanka Confrontation', desc: 'Engage in a friendly Match against another Guild.', unlocked: currentGuild ? currentGuild.totalWins >= 40 : false, icon: '⚔️' },
    { title: 'Sita Devotion Shield', desc: 'Rama matches with 100% deduction precision.', unlocked: false, icon: '🛡️' }
  ];

  // Auto-authenticate & test connection
  useEffect(() => {
    let active = true;
    const testConnection = async () => {
      try {
        await getDocFromServer(doc(db, 'test', 'connection'));
      } catch (error) {
        if (error instanceof Error && error.message.includes('the client is offline')) {
          console.info("The application appears to be running on an offline sandboxed database.");
        }
      }
    };
    testConnection();

    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!active) return;
      if (user) {
        setCurrentUser(user);
        setAuthError(null);
      } else {
        try {
          const cred = await signInAnonymously(auth);
          setCurrentUser(cred.user);
          setAuthError(null);
        } catch (err: any) {
          console.info("Anonymous auth is restricted by current project rules. Falling back to local offline session with Google Authentication option:", err?.message || err);
          if (err?.code === 'auth/admin-restricted-operation' || err?.message?.includes('admin-restricted-operation')) {
            setAuthError('anonymous-disabled');
          } else {
            setAuthError(err?.message || 'auth-error');
          }
        }
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  // Standard Google and Sign out handler triggers
  const handleGoogleSignIn = async () => {
    setIsSigningIn(true);
    audio.playSuccess();
    try {
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
    } catch (err: any) {
      console.warn("Sign-in with Google was aborted or failed:", err);
      alert("Sign-in failed. Please verify popup permissions / project config: " + (err?.message || "unknown error"));
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    audio.playWrong();
    try {
      await signOut(auth);
      setCurrentUser(null);
      setAuthError(null);
    } catch (err) {
      console.error("Sign-out error: ", err);
    }
  };

  // Listen to all guilds in real-time to allow instant query searches
  useEffect(() => {
    if (!currentUser) return;

    let didSeed = false;

    const q = query(collection(db, 'guilds'), limit(50));
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const list: GuildConfig[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as GuildConfig);
      });
      
      // Merge with default preset teams
      const combined = [...list];
      PRESET_GUILDS.forEach((preset) => {
        if (!combined.some(g => g.id === preset.id || g.code === preset.code)) {
          combined.push(preset);
        }
      });
      setAllGuildsList(combined);

      // Seed preset guilds database records to Firestore to sync across all external clients/PlayStore
      if (!didSeed && list.length < PRESET_GUILDS.length) {
        didSeed = true;
        for (const preset of PRESET_GUILDS) {
          try {
            const guildRef = doc(db, 'guilds', preset.id);
            const guildDoc = await getDoc(guildRef);
            if (!guildDoc.exists()) {
              await setDoc(guildRef, preset);
              
              // Seed initial default roster members list matching original metadata
              for (const m of DEFAULT_MEMBERS) {
                try {
                  await setDoc(doc(db, `guilds/${preset.id}/members`, m.id), m);
                } catch (memberErr) {
                  console.warn("Could not seed default member roster profile:", memberErr);
                }
              }

              const systemInitMsg: GuildChat = {
                id: `chat_init_${preset.id}`,
                senderName: 'System',
                message: `The Guild Division "${preset.name}" is online and operational in the cloud database! ⚔️`,
                timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                isSystem: true
              };
              try {
                await setDoc(doc(db, `guilds/${preset.id}/chats`, systemInitMsg.id), systemInitMsg);
              } catch (chatErr) {
                console.warn("Could not seed system greeting message:", chatErr);
              }
            }
          } catch (seedErr) {
            console.warn(`Error seeding preset guild ${preset.id}:`, seedErr);
          }
        }
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, 'guilds');
    });

    return unsubscribe;
  }, [currentUser]);

  // Sync current active guild state, rosters, and chats from Firebase
  useEffect(() => {
    if (!currentUser || !currentGuild) {
      return;
    }

    const guildId = currentGuild.id;

    // Real-time automatic enrollment to keep active users properly listed on database roster
    const ensureRosterMembership = async () => {
      try {
        const memberRef = doc(db, `guilds/${guildId}/members`, currentUser.uid);
        const memberDoc = await getDoc(memberRef);
        if (!memberDoc.exists()) {
          const memberProfile: GuildMember = {
            id: currentUser.uid,
            name: myUsername || 'DharmicWarrior',
            role: 'MEMBER',
            isOnline: true,
            joinedAt: new Date().toLocaleDateString(),
            level: Math.floor(Math.random() * 15) + 20,
            trophies: Math.floor(Math.random() * 300) + 400
          };
          await setDoc(memberRef, memberProfile);

          const systemJoinMsg: GuildChat = {
            id: `chat_join_${currentUser.uid}_${Date.now()}`,
            senderName: 'System',
            message: `${myUsername || 'A player'} has enlisted in the division roster! 🦁`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            isSystem: true
          };
          await setDoc(doc(db, `guilds/${guildId}/chats`, systemJoinMsg.id), systemJoinMsg);
        }
      } catch (err) {
        console.warn("Could not ensure roster membership in current guild:", err);
      }
    };
    ensureRosterMembership();

    // 1. Guild document sync
    const unsubscribeGuild = onSnapshot(doc(db, 'guilds', guildId), (docSnapshot) => {
      if (docSnapshot.exists()) {
        setCurrentGuild(docSnapshot.data() as GuildConfig);
      }
    }, (error) => {
      const errStr = (error?.message || error?.code || String(error) || '').toLowerCase();
      if (errStr.includes('permission') || errStr.includes('denied')) {
        console.warn("Permission revoked/cancelled for guild listener.");
        return;
      }
      handleFirestoreError(error, OperationType.GET, `guilds/${guildId}`);
    });

    // 2. Room members sync
    const unsubscribeMembers = onSnapshot(collection(db, `guilds/${guildId}/members`), (snapshot) => {
      const list: GuildMember[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as GuildMember);
      });
      setMembers(list);
    }, (error) => {
      const errStr = (error?.message || error?.code || String(error) || '').toLowerCase();
      if (errStr.includes('permission') || errStr.includes('denied')) {
        console.warn("Permission revoked/cancelled for members listener.");
        return;
      }
      handleFirestoreError(error, OperationType.LIST, `guilds/${guildId}/members`);
    });

    // 3. Room chats sync
    const chatsQuery = query(collection(db, `guilds/${guildId}/chats`), limit(50));
    const unsubscribeChats = onSnapshot(chatsQuery, (snapshot) => {
      const list: GuildChat[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as GuildChat);
      });
      // Sort chronologically using ID format
      list.sort((a, b) => a.id.localeCompare(b.id));
      setChatFeed(list);
    }, (error) => {
      // Gracefully ignore permission errors on active snapshot when user leaves/switches guilds
      const errStr = (error?.message || error?.code || String(error) || '').toLowerCase();
      if (errStr.includes('permission') || errStr.includes('denied')) {
        console.warn("Permission revoked/cancelled for chats listener.");
        return;
      }
      handleFirestoreError(error, OperationType.LIST, `guilds/${guildId}/chats`);
    });

    // 4. Lobby state sync
    const lobbyRef = doc(db, `guilds/${guildId}/lobby`, 'state');
    const unsubscribeLobby = onSnapshot(lobbyRef, (docSnapshot) => {
      if (docSnapshot.exists()) {
        setLobby(docSnapshot.data() as GuildMatchLobby);
      } else {
        const initialLobby: GuildMatchLobby = {
          id: `lob_${guildId}`,
          creatorId: currentUser.uid,
          creatorName: myUsername || 'Host',
          matchType: 'RANKED',
          status: 'PENDING',
          participants: [
            { id: currentUser.uid, name: myUsername || 'Host', isReady: false }
          ]
        };
        setDoc(lobbyRef, initialLobby).catch(console.error);
      }
    }, (error) => {
      const errStr = (error?.message || error?.code || String(error) || '').toLowerCase();
      if (errStr.includes('permission') || errStr.includes('denied')) {
        console.warn("Permission revoked/cancelled for lobby listener.");
        return;
      }
      handleFirestoreError(error, OperationType.GET, `guilds/${guildId}/lobby/state`);
    });

    return () => {
      unsubscribeGuild();
      unsubscribeMembers();
      unsubscribeChats();
      unsubscribeLobby();
    };
  }, [currentUser, currentGuild?.id]);

  // Listen to enrollments/requests live on Firebase for Leaders/Admins
  useEffect(() => {
    if (!currentUser || !currentGuild) {
      setJoinRequests([]);
      return;
    }

    const myMemberProfile = members.find(m => m.id === currentUser.uid);
    const isPrivileged = myMemberProfile?.role === 'OWNER' || myMemberProfile?.role === 'ADMIN';

    if (!isPrivileged) {
      setJoinRequests([]);
      return;
    }

    const guildId = currentGuild.id;
    const requestsQuery = collection(db, `guilds/${guildId}/requests`);
    const unsubscribeRequests = onSnapshot(requestsQuery, (snapshot) => {
      const list: GuildJoinRequest[] = [];
      snapshot.forEach((docSnap) => {
        list.push(docSnap.data() as GuildJoinRequest);
      });
      setJoinRequests(list);
    }, (error) => {
      const errStr = (error?.message || error?.code || String(error) || '').toLowerCase();
      if (errStr.includes('permission') || errStr.includes('denied')) {
        console.warn("Permission revoked or denied for requests listener.");
        return;
      }
      handleFirestoreError(error, OperationType.LIST, `guilds/${guildId}/requests`);
    });

    return unsubscribeRequests;
  }, [currentUser, currentGuild?.id, members]);

  // Keep active user presence registered in the multiplayer Lobby deck
  useEffect(() => {
    if (!currentUser || !currentGuild || !lobby.id || activeTab !== 'LOBBY') {
      return;
    }

    const hasMe = lobby.participants.some(p => p.id === currentUser.uid);
    if (!hasMe) {
      const updated = [
        ...lobby.participants.filter(p => p.id !== currentUser.uid),
        { id: currentUser.uid, name: myUsername || 'Player', isReady: false }
      ];
      const lobbyRef = doc(db, `guilds/${currentGuild.id}/lobby`, 'state');
      updateDoc(lobbyRef, { participants: updated }).catch(console.error);
    }
  }, [currentUser, currentGuild?.id, activeTab, lobby.id, myUsername]);

  // Auto scroll chat
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatFeed]);

  // Update visual names on Firebase members roster
  const handleSaveNickname = async () => {
    if (!editNameInput.trim()) return;
    audio.playSuccess();
    setMyUsername(editNameInput);
    localStorage.setItem('ramudu_username', editNameInput);
    setIsEditingName(false);

    if (currentGuild && currentUser) {
      try {
        const memberRef = doc(db, `guilds/${currentGuild.id}/members`, currentUser.uid);
        await updateDoc(memberRef, { name: editNameInput });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `guilds/${currentGuild.id}/members/${currentUser.uid}`);
      }
    }
  };

  // Handle send message
  const handleSendMessage = async (textToSend?: string) => {
    const rawMsg = textToSend || chatMessage;
    if (!rawMsg.trim()) return;

    audio.playPluck(600, 0.1);
    const timeString = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    // Identify current user role
    const currentMyRole = members.find(m => m.id === myId)?.role || 'MEMBER';

    const newMsg: GuildChat = {
      id: `chat_${Date.now()}_${Math.random().toString(36).substring(2,6)}`,
      senderName: myUsername,
      senderRole: currentMyRole,
      message: rawMsg,
      timestamp: timeString
    };

    if (!textToSend) setChatMessage('');

    if (currentGuild) {
      try {
        await setDoc(doc(db, `guilds/${currentGuild.id}/chats`, newMsg.id), newMsg);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `guilds/${currentGuild.id}/chats/${newMsg.id}`);
      }
    } else {
      // Static presets fallback local array
      setChatFeed(prev => [...prev, newMsg]);

      if (rawMsg.toLowerCase().includes('hello') || rawMsg.toLowerCase().includes('hi')) {
        setTimeout(() => {
          setChatFeed(prev => [...prev, {
            id: `static_bot_${Date.now()}`,
            senderName: 'Hanuman_Doot',
            senderRole: 'MEMBER',
            message: 'Greetings Owner! Ready to find Sita anytime! 🏹',
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
          }]);
          audio.playPluck(500, 0.15);
        }, 1000);
      }
    }
  };

  const handleSendEmoji = (emoji: string) => {
    handleSendMessage(emoji);
  };

  // Build real or preset search
  const handleSearchGuild = () => {
    audio.playPluck(380, 0.25);
    const codeSearched = searchCode.trim().toUpperCase();
    const match = allGuildsList.find(g => g.code === codeSearched || g.name.toUpperCase().includes(codeSearched));
    if (match) {
      setSearchedGuildResult(match);
      setHasRequestedToJoin(false);
    } else {
      setSearchedGuildResult(null);
    }
  };

  const submitJoinRequest = async () => {
    if (!searchedGuildResult || !currentUser) return;
    audio.playSuccess();
    setHasRequestedToJoin(true);

    if (searchedGuildResult.isPublic) {
      // Connect member node inside Firebase in real-time
      const memberProfile: GuildMember = {
        id: currentUser.uid,
        name: myUsername,
        role: 'MEMBER',
        isOnline: true,
        joinedAt: new Date().toLocaleDateString(),
        level: 42,
        trophies: 850
      };

      const systemJoinMsg: GuildChat = {
        id: `chat_join_${currentUser.uid}_${Date.now()}`,
        senderName: 'System',
        message: `${myUsername} has requested-enlisted into the guild roster! 🦁`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isSystem: true
      };

      try {
        await setDoc(doc(db, `guilds/${searchedGuildResult.id}/members`, currentUser.uid), memberProfile);
        await setDoc(doc(db, `guilds/${searchedGuildResult.id}/chats`, systemJoinMsg.id), systemJoinMsg);

        setCurrentGuild(searchedGuildResult);
        setActiveTab('DASHBOARD');
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `guilds/${searchedGuildResult.id}/members/${currentUser.uid}`);
      }
    } else {
      const requestPayload: GuildJoinRequest = {
        id: currentUser.uid,
        name: myUsername || 'Player',
        level: Math.floor(Math.random() * 10) + 20,
        requestedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      };
      try {
        await setDoc(doc(db, `guilds/${searchedGuildResult.id}/requests`, currentUser.uid), requestPayload);
        alert("Enlistment successfully dispatched! Roster owner approval is pending review.");
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `guilds/${searchedGuildResult.id}/requests/${currentUser.uid}`);
      }
    }
  };

  // Create real-time Guild stored inside Firestore
  const handleCreateGuild = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!creationName.trim() || !creationTag.trim() || !currentUser) return;

    audio.playSuccess();
    const guildId = `guild_${Date.now()}`;
    const code = Math.random().toString(36).substring(2, 8).toUpperCase();
    
    const newGuild: GuildConfig = {
      id: guildId,
      name: creationName,
      tag: creationTag.toUpperCase(),
      logo: creationLogo,
      description: creationDesc || 'Welcome to our brand new division!',
      code,
      isPublic: creationIsPublic,
      maxMembers: creationMaxLimit,
      points: 1000,
      totalWins: 0,
      matchesPlayed: 0,
      rank: 99,
      winRate: 0
    };

    const memberProfile: GuildMember = {
      id: currentUser.uid,
      name: myUsername,
      role: 'OWNER',
      isOnline: true,
      joinedAt: new Date().toLocaleDateString(),
      level: 42,
      trophies: 850
    };

    const systemInitMsg: GuildChat = {
      id: `chat_init_${guildId}`,
      senderName: 'System',
      message: `The Guild Division "${creationName}" has been established! Use invitation code ${code} to invite members in real-time. ⚔️`,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isSystem: true
    };

    try {
      await setDoc(doc(db, 'guilds', guildId), newGuild);
      await setDoc(doc(db, `guilds/${guildId}/members`, currentUser.uid), memberProfile);
      await setDoc(doc(db, `guilds/${guildId}/chats`, systemInitMsg.id), systemInitMsg);

      setCurrentGuild(newGuild);
      setMembers([memberProfile]);
      setActiveTab('DASHBOARD');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `guilds/${guildId}`);
    }
  };

  // Leave active team
  const handleLeaveGuild = async () => {
    audio.playWrong();
    if (currentUser && currentGuild) {
      const systemLeaveMsg: GuildChat = {
        id: `chat_leave_${currentUser.uid}_${Date.now()}`,
        senderName: 'System',
        message: `${myUsername} has departed from the guild roster.`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isSystem: true
      };
      
      // Post leave message first (wrap in safe try-catch structure)
      try {
        await setDoc(doc(db, `guilds/${currentGuild.id}/chats`, systemLeaveMsg.id), systemLeaveMsg);
      } catch (chatError) {
        console.warn("Could not post system leave message:", chatError);
      }
      
      // Remove profile from the members directory (wrap in safe try-catch structure)
      try {
        await deleteDoc(doc(db, `guilds/${currentGuild.id}/members`, currentUser.uid));
      } catch (memberError) {
        console.warn("Could not delete from members subcollection:", memberError);
      }
    }

    setCurrentGuild(null);
    setMembers([]);
    setSearchCode('');
    setSearchedGuildResult(null);
  };

  // Real-time admin operations
  const handlePromoteMember = async (id: string) => {
    audio.playSuccess();
    const targetedMember = members.find(m => m.id === id);
    if (!targetedMember) return;

    if (currentGuild) {
      const nextRole: GuildRole = targetedMember.role === 'MEMBER' ? 'ADMIN' : 'OWNER';
      try {
        await updateDoc(doc(db, `guilds/${currentGuild.id}/members`, id), { role: nextRole });
        if (nextRole === 'OWNER' && currentUser) {
          await updateDoc(doc(db, `guilds/${currentGuild.id}/members`, currentUser.uid), { role: 'ADMIN' });
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `guilds/${currentGuild.id}/members/${id}`);
      }
    } else {
      setMembers(prev => prev.map(m => {
        if (m.id === id) {
          const nextRole: GuildRole = m.role === 'MEMBER' ? 'ADMIN' : 'OWNER';
          if (nextRole === 'OWNER') {
            return { ...m, role: 'OWNER' };
          }
          return { ...m, role: nextRole };
        }
        if (m.id === 'usr_owner' && m.role === 'OWNER') {
          return { ...m, role: 'ADMIN' };
        }
        return m;
      }));
    }
  };

  const handleDemoteMember = async (id: string) => {
    audio.playWrong();
    if (currentGuild) {
      try {
        await updateDoc(doc(db, `guilds/${currentGuild.id}/members`, id), { role: 'MEMBER' });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `guilds/${currentGuild.id}/members/${id}`);
      }
    } else {
      setMembers(prev => prev.map(m => {
        if (m.id === id && m.role === 'ADMIN') {
          return { ...m, role: 'MEMBER' };
        }
        return m;
      }));
    }
  };

  const handleKickMember = async (id: string) => {
    audio.playWrong();
    if (currentGuild) {
      try {
        await deleteDoc(doc(db, `guilds/${currentGuild.id}/members`, id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `guilds/${currentGuild.id}/members/${id}`);
      }
    } else {
      setMembers(prev => prev.filter(m => m.id !== id));
    }
  };

  const handleAcceptRequest = async (reqId: string, name: string) => {
    audio.playSuccess();
    if (currentGuild) {
      const memberProfile: GuildMember = {
        id: reqId,
        name,
        role: 'MEMBER',
        isOnline: false,
        joinedAt: new Date().toLocaleDateString(),
        level: 28,
        trophies: 450
      };

      const systemJoinMsg: GuildChat = {
        id: `chat_join_${reqId}_${Date.now()}`,
        senderName: 'System',
        message: `${name} has joined the guild! Bring out the cards. 🎴`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isSystem: true
      };

      try {
        await setDoc(doc(db, `guilds/${currentGuild.id}/members`, reqId), memberProfile);
        await setDoc(doc(db, `guilds/${currentGuild.id}/chats`, systemJoinMsg.id), systemJoinMsg);
        await deleteDoc(doc(db, `guilds/${currentGuild.id}/requests`, reqId));
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `guilds/${currentGuild.id}/members/${reqId}`);
      }
    } else {
      setJoinRequests(prev => prev.filter(r => r.id !== reqId));
      setMembers(prev => [...prev, {
        id: `usr_${Date.now()}`,
        name,
        role: 'MEMBER',
        isOnline: true,
        joinedAt: 'Today',
        level: 28,
        trophies: 450
      }]);

      setChatFeed(prev => [...prev, {
        id: Math.random().toString(),
        senderName: 'System',
        message: `${name} has joined the guild! Bring out the cards. 🎴`,
        timestamp: 'Just Now',
        isSystem: true
      }]);
    }
  };

  const handleDeclineRequest = async (reqId: string) => {
    audio.playWrong();
    if (currentGuild) {
      try {
        await deleteDoc(doc(db, `guilds/${currentGuild.id}/requests`, reqId));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `guilds/${currentGuild.id}/requests/${reqId}`);
      }
    } else {
      setJoinRequests(prev => prev.filter(r => r.id !== reqId));
    }
  };

  // Ready State Lobby simulations and Cloud syncing
  const handleToggleLobbyReady = async (pId: string) => {
    audio.playPluck(440, 0.15);
    if (currentGuild) {
      try {
        const lobbyRef = doc(db, `guilds/${currentGuild.id}/lobby`, 'state');
        const updatedParticipants = lobby.participants.map(p => 
          p.id === pId ? { ...p, isReady: !p.isReady } : p
        );
        await updateDoc(lobbyRef, { participants: updatedParticipants });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `guilds/${currentGuild.id}/lobby/state`);
      }
    } else {
      setLobby(prev => ({
        ...prev,
        participants: prev.participants.map(p => 
          p.id === pId ? { ...p, isReady: !p.isReady } : p
        )
      }));
    }
  };

  const handleLaunchLobbyMatch = async () => {
    const anyUnready = lobby.participants.some(p => !p.isReady);
    if (anyUnready) {
      audio.playWrong();
      alert("All members must toggle ready status to launch matches!");
      return;
    }

    audio.playSuccess();
    
    if (currentGuild) {
      try {
        const lobbyRef = doc(db, `guilds/${currentGuild.id}/lobby`, 'state');
        await updateDoc(lobbyRef, { status: 'LAUNCHED' });

        setTimeout(async () => {
          const isWin = Math.random() > 0.3;
          const pointDiff = isWin ? 150 : -40;
          
          const guildRef = doc(db, 'guilds', currentGuild.id);
          const nextWins = currentGuild.totalWins + (isWin ? 1 : 0);
          const nextPlayed = currentGuild.matchesPlayed + 1;
          const nextPoints = Math.max(100, currentGuild.points + pointDiff);
          const nextWinRate = Math.round((nextWins / nextPlayed) * 100);

          await updateDoc(guildRef, {
            totalWins: nextWins,
            matchesPlayed: nextPlayed,
            points: nextPoints,
            winRate: nextWinRate
          });

          const matchResolutionMsg: GuildChat = {
            id: `chat_match_${Date.now()}`,
            senderName: 'System',
            message: isWin 
              ? `🏆 Team Match Won! Recieved +150 Guild Points. Great deduction work!`
              : `💀 Team Match Defeat. Lost 40 points. Gather and recover dharma!`,
            timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            isSystem: true
          };

          await setDoc(doc(db, `guilds/${currentGuild.id}/chats`, matchResolutionMsg.id), matchResolutionMsg);
          await updateDoc(lobbyRef, { status: 'PENDING' });
          setActiveTab('DASHBOARD');
        }, 2500);
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `guilds/${currentGuild.id}`);
      }
    } else {
      // Mock fallback update
      setLobby(prev => ({ ...prev, status: 'LAUNCHED' }));
      setTimeout(() => {
        const isWin = Math.random() > 0.3;
        const pointDiff = isWin ? 150 : -40;
        setCurrentGuild(prev => {
          if (!prev) return null;
          const newWins = prev.totalWins + (isWin ? 1 : 0);
          const newPlayed = prev.matchesPlayed + 1;
          return {
            ...prev,
            totalWins: newWins,
            matchesPlayed: newPlayed,
            points: Math.max(100, prev.points + pointDiff),
            winRate: Math.round((newWins / newPlayed) * 100)
          };
        });

        setChatFeed(prev => [...prev, {
          id: Math.random().toString(),
          senderName: 'System',
          message: isWin 
            ? `🏆 Team Match Won! Recieved +150 Guild Points. Great deduction work!`
            : `💀 Team Match Defeat. Lost 40 points. Gather and recover dharma!`,
          timestamp: 'Just Now',
          isSystem: true
        }]);

        setLobby(prev => ({ ...prev, status: 'PENDING' }));
        setActiveTab('DASHBOARD');
      }, 2500);
    }
  };

  const botJoinLobby = async () => {
    audio.playSuccess();
    const newBot = { id: `bot_${Date.now()}`, name: `BotArmy_${Math.floor(Math.random() * 100)}`, isReady: true };
    if (currentGuild) {
      try {
        const lobbyRef = doc(db, `guilds/${currentGuild.id}/lobby`, 'state');
        await updateDoc(lobbyRef, {
          participants: [...lobby.participants, newBot]
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `guilds/${currentGuild.id}/lobby/state`);
      }
    } else {
      setLobby(prev => ({
        ...prev,
        participants: [...prev.participants, newBot]
      }));
    }
  };

  return (
    <div className="bg-slate-900 border border-amber-500/20 rounded-2xl p-3 sm:p-4 shadow-2xl relative">
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-red-500 via-amber-500 to-yellow-500" />
      
      {/* Title block */}
      <div className="flex flex-col gap-1.5 border-b border-slate-800 pb-3 mb-3">
        <div className="flex justify-between items-start">
          <div>
            <span className="text-[8px] tracking-wider font-mono text-amber-500 uppercase block font-bold">FF Division Module</span>
            <h2 className="text-xs sm:text-sm font-serif font-black text-slate-100 flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-amber-500" />
              Veda Guild Headquarters
            </h2>
          </div>
          {currentGuild && (
            <button
              onClick={handleLeaveGuild}
              className="text-[8px] px-2 py-0.5 border border-red-500/20 text-red-400 bg-red-500/5 rounded hover:bg-red-500/10 hover:border-red-500/35 transition-all font-mono uppercase tracking-tight"
            >
              Exit
            </button>
          )}
        </div>
        
        {currentGuild ? (
          <div className="flex items-center gap-2 bg-slate-950 px-2.5 py-1.5 border border-slate-850 rounded-lg">
            <div className="text-lg">{currentGuild.logo}</div>
            <div className="min-w-0">
              <h4 className="text-[10px] font-bold text-slate-200 font-serif truncate">
                [{currentGuild.tag}] {currentGuild.name}
              </h4>
              <span className="text-[8.5px] font-mono text-amber-500 block">Guild ID: #{currentGuild.code}</span>
            </div>
          </div>
        ) : (
          <p className="text-[9.5px] text-slate-400">Manage associations, launch matches instantly, and discuss strategies real-time.</p>
        )}

        {/* Real-time Nickname customisation & Integrated Google Auth status on Agent Name row */}
        <div className="flex flex-col gap-2 border-t border-slate-800/40 pt-2 mt-2">
          <div className="flex items-center justify-between gap-1.5 text-[10px] text-slate-300">
            <div className="flex items-center gap-1.5 min-w-0 bg-slate-950/20 px-2 py-1 rounded border border-slate-800/30">
              <span className="text-slate-500 font-mono text-[8.5px] uppercase shrink-0 font-bold text-amber-500/85">Active Node:</span>
              {isEditingName ? (
                <div className="flex items-center gap-1 min-w-0">
                  <input
                    type="text"
                    maxLength={16}
                    value={editNameInput}
                    onChange={(e) => setEditNameInput(e.target.value)}
                    className="bg-slate-950 border border-slate-850 rounded px-1.5 py-0.5 font-sans text-[10px] text-slate-200 font-bold max-w-[80px] outline-none"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') handleSaveNickname();
                    }}
                    autoFocus
                  />
                  <button
                    onClick={handleSaveNickname}
                    className="text-[8px] font-mono text-emerald-400 px-1 py-0.5 hover:text-emerald-300 transition-colors uppercase font-black shrink-0 cursor-pointer"
                  >
                    Save
                  </button>
                  <button
                    onClick={() => setIsEditingName(false)}
                    className="text-[8px] font-mono text-slate-500 px-1 py-0.5 hover:text-slate-400 transition-colors uppercase shrink-0 cursor-pointer"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-emerald-400 font-extrabold tracking-tight truncate max-w-[100px]">{myUsername}</span>
                  <button
                    onClick={() => {
                      setEditNameInput(myUsername);
                      setIsEditingName(true);
                    }}
                    className="text-slate-300 hover:text-white p-0.5 transition-colors shrink-0 cursor-pointer"
                    title="Modify identity name"
                  >
                    <Edit2 className="w-2.5 h-2.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Google Sign In status + Button directly integrated */}
            <div className="shrink-0 flex items-center gap-1.5 font-mono text-[8.5px]">
              {currentUser?.email ? (
                <div className="flex items-center gap-1">
                  <span className="text-emerald-400 font-black border border-emerald-500/10 bg-emerald-500/5 px-1 py-0.5 rounded text-[7.5px] uppercase" title={`Verified email: ${currentUser.email}`}>Verified</span>
                  <button
                    onClick={handleSignOut}
                    className="text-red-400 hover:text-red-300 transition-colors uppercase font-bold cursor-pointer"
                    title={`Sign out from ${currentUser.email}`}
                  >
                    Log Out
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={handleGoogleSignIn}
                  disabled={isSigningIn}
                  className="text-amber-500 hover:text-amber-400 font-bold uppercase border border-amber-500/25 bg-amber-500/5 px-2 py-0.5 rounded transition-all cursor-pointer disabled:opacity-50"
                  title="Link with Google Account to unlock matches"
                >
                  {isSigningIn ? '...' : 'Sign In'}
                </button>
              )}
            </div>
          </div>
          
          <div className="flex items-center justify-between text-[8px] text-slate-600 font-mono px-1">
            <span>UID: {currentUser?.uid?.substring(0, 6) || 'Guest'}...</span>
            {authError === 'anonymous-disabled' && !currentUser?.email && (
              <span className="text-amber-500/80 animate-pulse uppercase tracking-wider font-bold">⚠️ DB Sign-in Required</span>
            )}
          </div>
        </div>
      </div>

      {/* ===================== NO GUILD STATE (Create or Join) ====================== */}
      {!currentGuild ? (
        <div className="grid grid-cols-1 gap-4 py-1">
          
          {/* Join Guild Panel */}
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-teal-500/10 flex items-center justify-center shrink-0">
                <UserPlus className="w-4 h-4 text-teal-400" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs font-bold font-serif text-slate-200">Enlist in an Existing Guild</h3>
                <p className="text-[9.5px] text-slate-400">Enter a unique Guild tag prefix or Team code</p>
              </div>
            </div>

            <div className="flex gap-1.5">
              <input
                type="text"
                placeholder="e.g. SIT22Y or LANKA"
                value={searchCode}
                onChange={(e) => setSearchCode(e.target.value)}
                className="bg-slate-900 border border-slate-800 rounded-md px-2.5 py-1.5 text-xs text-slate-100 placeholder-slate-650 focus:border-amber-500 focus:outline-none flex-1 font-mono"
              />
              <button
                onClick={handleSearchGuild}
                className="px-3 py-1.5 bg-slate-900 hover:bg-slate-850 text-slate-200 border border-slate-800 rounded-md text-xs font-semibold transition-all font-mono"
              >
                Search
              </button>
            </div>

            {/* Searched item results */}
            <AnimatePresence mode="wait">
              {searchedGuildResult ? (
                <motion.div
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="bg-slate-900 p-2.5 rounded-lg border border-slate-850 space-y-2"
                >
                  <div className="flex items-center justify-between pb-1.5 border-b border-slate-850">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="text-2xl shrink-0">{searchedGuildResult.logo}</span>
                      <div className="min-w-0">
                        <h4 className="text-[11px] font-serif font-black text-slate-200 truncate">
                          [{searchedGuildResult.tag}] {searchedGuildResult.name}
                        </h4>
                        <p className="text-[8.5px] text-slate-500 font-mono">Code: {searchedGuildResult.code}</p>
                      </div>
                    </div>
                    <span className="text-[8px] px-1.5 py-0.5 rounded font-mono bg-emerald-500/10 text-emerald-400 shrink-0 font-bold">
                      {searchedGuildResult.isPublic ? 'PUBLIC' : 'CLOSED'}
                    </span>
                  </div>

                  <p className="text-[10px] text-slate-400 leading-snug italic">&quot;{searchedGuildResult.description}&quot;</p>

                  <div className="grid grid-cols-3 gap-1 text-center text-[9px] font-mono">
                    <div className="bg-slate-950 p-1 rounded">
                      <span className="text-slate-500 block text-[7.5px] scale-90">Rank</span>
                      <span className="text-amber-400 font-bold">#{searchedGuildResult.rank}</span>
                    </div>
                    <div className="bg-slate-950 p-1 rounded">
                      <span className="text-slate-500 block text-[7.5px] scale-90">Wins</span>
                      <span className="text-amber-400 font-bold">{searchedGuildResult.totalWins}</span>
                    </div>
                    <div className="bg-slate-950 p-1 rounded">
                      <span className="text-slate-500 block text-[7.5px] scale-90">Pts</span>
                      <span className="text-amber-400 font-bold">{searchedGuildResult.points}</span>
                    </div>
                  </div>

                  <button
                    onClick={submitJoinRequest}
                    disabled={hasRequestedToJoin}
                    className="w-full py-1.5 bg-amber-500 text-slate-950 font-black text-[10px] rounded hover:bg-amber-600 transition-all uppercase tracking-wider cursor-pointer"
                  >
                    {hasRequestedToJoin 
                      ? 'Request Enlisted Successfully ✅' 
                      : searchedGuildResult.isPublic ? 'Instantly Join Team' : 'Send Request'
                    }
                  </button>
                </motion.div>
              ) : searchCode ? (
                <p className="text-[9.5px] text-slate-500 py-1">No matching guilds. Try &quot;LANKA&quot; or &quot;SIT22Y&quot;.</p>
              ) : null}
            </AnimatePresence>

            <div className="text-[9px] text-slate-500 bg-slate-900/30 p-2 border border-slate-900 rounded-md leading-relaxed">
              💡 <strong>Hint:</strong> Use preset codes like <strong className="text-amber-500 font-mono">RAV10G</strong> or <strong className="text-amber-500 font-mono">VAN99A</strong> to instantly find preconfigured server lists.
            </div>
          </div>

          {/* Create Guild Form */}
          <form 
            onSubmit={handleCreateGuild} 
            className="bg-slate-950 p-4 rounded-xl border border-orange-500/30 space-y-4 relative overflow-hidden backdrop-blur-md shadow-[0_0_20px_rgba(239,68,68,0.07)]"
          >
            {/* Red alert bar on side */}
            <div className="absolute top-0 bottom-0 left-0 w-1 bg-gradient-to-b from-red-500 via-orange-500 to-amber-500" />
            
            <div className="pl-2">
              <div className="flex items-center gap-2">
                <span className="text-red-500 font-mono text-[9px] font-bold tracking-widest uppercase">FF Division</span>
                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
              </div>
              <h3 className="text-xs font-black tracking-wider text-slate-100 uppercase font-sans">
                Create Free Fire Guild
              </h3>
              <p className="text-[10px] text-slate-400 leading-snug">
                Establish your custom group, recruit players, and clash in official lobbies!
              </p>
            </div>

            {/* Grid for Name and Tag */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pl-2">
              <div className="space-y-1">
                <label className="block text-[9.5px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                  Guild Name
                </label>
                <input
                  type="text"
                  placeholder="e.g. VEDA WARRIORS"
                  value={creationName}
                  onChange={(e) => setCreationName(e.target.value)}
                  className="w-full bg-slate-900/90 border border-slate-800 text-slate-100 text-xs rounded-lg px-3 py-2 placeholder-slate-650 focus:border-orange-500 focus:outline-none transition-all font-bold uppercase"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[9.5px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                  Guild Tag (3-5 Letters)
                </label>
                <input
                  type="text"
                  placeholder="e.g. VEDA"
                  maxLength={5}
                  value={creationTag}
                  onChange={(e) => setCreationTag(e.target.value)}
                  className="w-full bg-slate-900/90 border border-slate-800 text-slate-100 text-xs rounded-lg px-3 py-2 placeholder-slate-655 focus:border-orange-500 focus:outline-none transition-all font-mono font-black uppercase tracking-widest"
                  required
                />
              </div>
            </div>

            {/* Emblem / Logo selection - horizontal grid buttons */}
            <div className="space-y-1.5 pl-2">
              <label className="block text-[9.5px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                Select Guild Badge Model
              </label>
              <div className="grid grid-cols-6 gap-2">
                {[
                  { icon: '🦁', val: '🦁', color: 'border-yellow-500/30 bg-yellow-500/5' },
                  { icon: '🏹', val: '🏹', color: 'border-blue-500/30 bg-blue-500/5' },
                  { icon: '👑', val: '👑', color: 'border-amber-500/30 bg-amber-500/5' },
                  { icon: '🔥', val: '🔥', color: 'border-red-500/30 bg-red-500/5' },
                  { icon: '🐒', val: '🐒', color: 'border-indigo-500/30 bg-indigo-500/5' },
                  { icon: '🌸', val: '🌸', color: 'border-pink-500/30 bg-pink-500/5' }
                ].map((item) => (
                  <button
                    key={item.val}
                    type="button"
                    onClick={() => {
                      audio.playPluck(480, 0.1);
                      setCreationLogo(item.val);
                    }}
                    className={`h-11 rounded-lg border-2 flex items-center justify-center text-xl transition-all hover:scale-105 active:scale-95 cursor-pointer ${
                      creationLogo === item.val
                        ? 'border-orange-500 bg-orange-500/20 scale-105 shadow-[0_0_10px_rgba(249,115,22,0.25)]'
                        : `${item.color} hover:border-slate-700`
                    }`}
                  >
                    {item.icon}
                  </button>
                ))}
              </div>
            </div>

            {/* Auto Join Options */}
            <div className="space-y-1.5 pl-2">
              <label className="block text-[9.5px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                Method of Approved Entry
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    audio.playPluck(400, 0.1);
                    setCreationIsPublic(true);
                  }}
                  className={`py-2 px-3 text-xs font-black uppercase tracking-wider rounded-lg border-2 transition-all cursor-pointer ${
                    creationIsPublic
                      ? 'border-orange-500 bg-orange-500/10 text-orange-400 font-bold shadow-[0_0_8px_rgba(249,115,22,0.15)]'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-705'
                  }`}
                >
                  Auto-Join (Open)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audio.playPluck(360, 0.1);
                    setCreationIsPublic(false);
                  }}
                  className={`py-2 px-3 text-xs font-black uppercase tracking-wider rounded-lg border-2 transition-all cursor-pointer ${
                    !creationIsPublic
                      ? 'border-orange-500 bg-orange-500/10 text-orange-400 font-bold shadow-[0_0_8px_rgba(249,115,22,0.15)]'
                      : 'border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-705'
                  }`}
                >
                  Leader Approval
                </button>
              </div>
            </div>

            {/* Slogan Motto input */}
            <div className="space-y-1 pl-2">
              <label className="block text-[9.5px] font-bold text-slate-400 uppercase tracking-wider font-mono">
                Guild Motto / Recruitment Slogan
              </label>
              <textarea
                placeholder="Declare your division strategy. No retreat, no surrender."
                rows={2}
                value={creationDesc}
                onChange={(e) => setCreationDesc(e.target.value)}
                className="w-full bg-slate-900/90 border border-slate-800 rounded-lg px-3 py-2 text-xs text-slate-100 focus:border-orange-500 focus:outline-none transition-all placeholder-slate-650 font-sans"
              />
            </div>

            {/* Submit Button */}
            <div className="pl-2 pt-1">
              <button
                type="submit"
                className="w-full py-3 bg-gradient-to-r from-red-600 via-orange-500 to-yellow-500 hover:brightness-110 active:scale-[0.98] text-slate-950 font-black text-xs rounded-xl uppercase tracking-widest shadow-[0_4px_12px_rgba(249,115,22,0.3)] transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <Trophy className="w-4 h-4 text-slate-950 stroke-[2.5]" />
                Establish Squad Division
              </button>
            </div>
          </form>

        </div>
      ) : (
        /* ===================== ACTIVE GUILD INTERFACES ====================== */
        <div className="space-y-3.5">
          
          {/* Tabs header - Custom Horizontally Scrollable on Mobile to prevent broken line wrapping */}
          <div className="flex overflow-x-auto whitespace-nowrap gap-1 border-b border-slate-850 pb-2 custom-scrollbar shadow-inner">
            {[
              { id: 'DASHBOARD', label: 'Overview' },
              { id: 'CHAT', label: 'Global Chat' },
              { id: 'MEMBERS', label: `Members (${members.length})` },
              { id: 'LOBBY', label: 'Active Lobby' },
              { id: 'LEADERBOARD', label: 'Standings' }
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => {
                  audio.playPluck(440, 0.1);
                  setActiveTab(tab.id as any);
                }}
                className={`px-2.5 py-1 text-[9.5px] font-bold uppercase tracking-tight rounded transition-all shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-amber-500/15 border border-amber-500/30 text-amber-400'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-950 border border-transparent'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="min-h-[350px]">
            <AnimatePresence mode="wait">
              
              {/* === TAB 1: DASHBOARD === */}
              {activeTab === 'DASHBOARD' && (
                <motion.div
                  key="dash"
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -5 }}
                  className="space-y-3.5"
                >
                  {/* Interactive Guild Search & Switcher Section */}
                  <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-850 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded bg-amber-500/10 flex items-center justify-center">
                          <Search className="w-3.5 h-3.5 text-amber-400" />
                        </div>
                        <div>
                          <h3 className="text-[10px] font-bold font-serif text-slate-200 uppercase tracking-wider">Search & Switch Guilds</h3>
                          <p className="text-[8px] text-slate-500 font-mono">Discover other active divisions in real-time</p>
                        </div>
                      </div>
                      {dashboardJoinSuccess && (
                        <span className="text-[8px] font-mono font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/20 px-1.5 py-0.5 rounded animate-pulse">
                          SWAP SUCCESSFUL!
                        </span>
                      )}
                    </div>

                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        placeholder="Search name or tag (e.g. SITA, RAV)..."
                        value={dashboardSearchQuery}
                        onChange={(e) => {
                          setDashboardSearchQuery(e.target.value);
                          // Live filter matches in search results
                          const codeSearched = e.target.value.trim().toUpperCase();
                          if (codeSearched) {
                            const exactOrContains = allGuildsList.find(g => 
                              g.code === codeSearched || 
                              g.tag === codeSearched || 
                              g.name.toUpperCase().includes(codeSearched)
                            );
                            setDashboardSelectResult(exactOrContains || null);
                          } else {
                            setDashboardSelectResult(null);
                          }
                        }}
                        className="bg-slate-900 border border-slate-800 rounded px-2 py-1 text-[11px] text-slate-100 placeholder-slate-650 focus:border-amber-500 focus:outline-none flex-1 font-mono"
                      />
                    </div>

                    {/* Displays searched results or recommended browse guilds */}
                    <div className="space-y-1.5">
                      {dashboardSelectResult ? (
                        <div className="bg-slate-900/60 p-2.5 rounded border border-amber-500/20 space-y-2">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-xl shrink-0">{dashboardSelectResult.logo}</span>
                              <div className="min-w-0">
                                <h4 className="text-[10px] font-bold text-slate-200 truncate">
                                  [{dashboardSelectResult.tag}] {dashboardSelectResult.name}
                                </h4>
                                <p className="text-[8px] text-slate-500 font-mono">Code: {dashboardSelectResult.code} • Rank: #{dashboardSelectResult.rank}</p>
                              </div>
                            </div>
                            <span className="text-[7.5px] px-1 py-0.5 rounded font-mono bg-amber-500/15 text-amber-400 font-bold">MATCH</span>
                          </div>
                          
                          <p className="text-[9.5px] text-slate-400 italic leading-snug">&quot;{dashboardSelectResult.description}&quot;</p>

                          <button
                            onClick={() => handleSwitchToGuildInDashboard(dashboardSelectResult)}
                            disabled={dashboardJoinSuccess}
                            className={`w-full py-1 text-[9px] rounded font-mono uppercase tracking-wider cursor-pointer font-bold transition-all ${
                              currentGuild.id === dashboardSelectResult.id
                                ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                : 'bg-amber-500 text-slate-950 hover:bg-amber-600'
                            }`}
                          >
                            {currentGuild.id === dashboardSelectResult.id 
                              ? 'Currently Active Team' 
                              : dashboardSelectResult.isPublic ? 'Leave Current & Swap Now ⚔️' : 'Send Enlistment Request'
                            }
                          </button>
                        </div>
                      ) : dashboardSearchQuery ? (
                        <p className="text-[9px] text-slate-500 italic py-1">No matching active guilds. Try searching &quot;SIT&quot; or &quot;RAV&quot;.</p>
                      ) : (
                        /* Standard Browse List */
                        <div className="space-y-1.5">
                          <span className="text-[8px] font-bold font-mono text-slate-500 uppercase tracking-wider block">Recommended Divisions to Swap To:</span>
                          <div className="grid grid-cols-1 gap-1 max-h-[120px] overflow-y-auto pr-1">
                            {allGuildsList
                              .filter(g => g.id !== currentGuild.id)
                              .slice(0, 3)
                              .map((g) => (
                                <div key={g.id} className="bg-slate-900/40 p-2 rounded border border-slate-850/60 flex items-center justify-between gap-2 hover:bg-slate-900/80 transition-all">
                                  <div className="flex items-center gap-1.5 min-w-0">
                                    <span className="text-base shrink-0">{g.logo}</span>
                                    <div className="min-w-0">
                                      <h5 className="text-[9.5px] font-bold text-slate-300 truncate">[{g.tag}] {g.name}</h5>
                                      <p className="text-[7.5px] text-slate-500 font-mono">Rank #{g.rank} • Pts: {g.points}</p>
                                    </div>
                                  </div>
                                  <button
                                    onClick={() => handleSwitchToGuildInDashboard(g)}
                                    className="text-[8px] font-mono bg-slate-950 hover:bg-amber-500 hover:text-slate-950 text-amber-500 px-2 py-0.5 border border-amber-500/20 hover:border-amber-500 rounded font-bold transition-all shrink-0 cursor-pointer"
                                  >
                                    Swap
                                  </button>
                                </div>
                              ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-3.5">
                    {/* Mission Statement */}
                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-850 space-y-2.5">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">{currentGuild.logo}</span>
                        <div>
                          <h3 className="text-[10px] font-bold font-serif text-slate-200 uppercase tracking-wider">Mission Statement & Rules</h3>
                          <p className="text-[8px] text-slate-500 font-mono">Formulated by Owner: RamaDev</p>
                        </div>
                      </div>

                      <p className="text-[10px] text-slate-300 leading-snug italic bg-slate-900/40 p-2 rounded border border-slate-850">
                        &quot;{currentGuild.description}&quot;
                      </p>


                    </div>

                    {/* Pending join requests column for Leaders/Admins */}
                    <div className="bg-slate-950 p-3 rounded-xl border border-slate-850 space-y-2.5">
                      <h3 className="text-[9px] font-bold font-mono text-amber-500 uppercase tracking-widest border-b border-slate-900 pb-1.5">
                        Enlistment Requests ({joinRequests.length})
                      </h3>

                      {joinRequests.length > 0 ? (
                        <div className="space-y-1.5 max-h-[150px] overflow-y-auto">
                          {joinRequests.map((req) => (
                            <div key={req.id} className="bg-slate-900 px-2.5 py-2 rounded border border-slate-850/60 flex items-center justify-between gap-2.5">
                              <div className="min-w-0">
                                <span className="text-[10.5px] font-bold text-slate-200 block truncate">{req.name}</span>
                                <span className="text-[8px] font-mono text-slate-500 block">Level {req.level} • {req.requestedAt}</span>
                              </div>
                              <div className="flex gap-1 shrink-0">
                                <button
                                  onClick={() => handleDeclineRequest(req.id)}
                                  className="text-[9px] px-2 py-0.5 bg-rose-500/10 text-rose-400 hover:bg-rose-500/20 border border-rose-500/10 rounded font-bold transition-all"
                                >
                                  No
                                </button>
                                <button
                                  onClick={() => handleAcceptRequest(req.id, req.name)}
                                  className="text-[9px] px-2 py-0.5 bg-teal-500/10 text-teal-400 hover:bg-teal-500/20 border border-teal-500/10 rounded font-bold transition-all"
                                >
                                  Yes
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-center py-4 bg-slate-900/10 border border-dashed border-slate-850/60 rounded">
                          <p className="text-[9px] text-slate-500">No pending enlistments. Invite code: <strong className="text-amber-500 font-mono">{currentGuild.code}</strong></p>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}

              {/* === TAB 2: CHAT === */}
              {activeTab === 'CHAT' && (
                <motion.div
                  key="chat"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="bg-slate-950 rounded-xl border border-slate-850 flex flex-col h-[320px] justify-between overflow-hidden"
                >
                  <div className="bg-slate-900 px-3 py-1.5 border-b border-slate-850 flex items-center justify-between">
                    <span className="text-[9px] font-bold font-serif text-slate-200 uppercase tracking-widest">Ayodhya Real-Time Chat Buffer</span>
                    <span className="text-[8px] font-mono text-slate-500">Secured</span>
                  </div>

                  {/* Messages Feed */}
                  <div className="flex-1 p-2.5 overflow-y-auto space-y-2 max-h-[200px] custom-scrollbar">
                    {chatFeed.map((msg) => {
                      if (msg.isSystem) {
                        return (
                          <div key={msg.id} className="text-center py-1 flex items-center justify-center">
                            <span className="text-[8px] bg-amber-500/10 text-amber-500 border border-amber-500/10 py-0.5 px-2.5 rounded-full font-mono max-w-[95%] truncate block">
                              SYSTEM: {msg.message}
                            </span>
                          </div>
                        );
                      }

                      return (
                        <div key={msg.id} className="flex flex-col space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className={`text-[8.5px] font-black ${
                              msg.senderRole === 'OWNER' ? 'text-red-400' : msg.senderRole === 'ADMIN' ? 'text-yellow-400' : 'text-blue-400'
                            }`}>
                              [{msg.senderRole || 'MEMBER'}] {msg.senderName.split(' ')[0]}
                            </span>
                            <span className="text-[7px] text-slate-500 font-mono">{msg.timestamp}</span>
                          </div>
                          <div className="p-2 bg-slate-900 rounded-lg border border-slate-850 text-[10px] text-slate-200 max-w-[85%] break-words self-start leading-tight font-sans shadow-sm">
                            {msg.message}
                          </div>
                        </div>
                      );
                    })}
                    <div ref={chatEndRef} />
                  </div>

                  {/* Emoji Quickbar */}
                  <div className="flex gap-1.5 px-2 py-0.5 bg-slate-900 border-t border-slate-850 overflow-x-auto whitespace-nowrap custom-scrollbar shrink-0">
                    {EMOJI_LIST.map((em) => (
                      <button
                        key={em}
                        onClick={() => handleSendEmoji(em)}
                        className="text-xs hover:scale-125 transition-transform py-0.5 shrink-0"
                      >
                        {em}
                      </button>
                    ))}
                  </div>

                  {/* Send Inputs */}
                  <div className="p-1.5 bg-slate-900 border-t border-slate-850 flex gap-1.5 shrink-0">
                    <input
                      type="text"
                      placeholder="Discuss strategy..."
                      value={chatMessage}
                      onChange={(e) => setChatMessage(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleSendMessage();
                      }}
                      className="bg-slate-950 border border-slate-800 rounded-md px-2 py-1 text-xs text-slate-200 placeholder-slate-650 focus:border-amber-500 focus:outline-none flex-1 font-sans"
                    />
                    <button
                      onClick={() => handleSendMessage()}
                      className="p-1.5 bg-amber-500 hover:bg-amber-600 rounded-md text-slate-950 transition-colors"
                    >
                      <Send className="w-3 h-3" />
                    </button>
                  </div>
                </motion.div>
              )}

              {/* === TAB 3: MEMBERS === */}
              {activeTab === 'MEMBERS' && (
                <motion.div
                  key="members"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-3 font-sans"
                >
                  <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-850">
                    <h4 className="text-[9px] font-bold font-mono text-amber-500 uppercase tracking-widest">Ownership & Admin Control</h4>
                    <p className="text-[8.5px] text-slate-400 leading-tight">Adjust team ranks or remove offline nodes</p>
                  </div>

                  <div className="space-y-1.5 max-h-[300px] overflow-y-auto custom-scrollbar pr-0.5">
                    {members.map((m) => (
                      <div key={m.id} className="bg-slate-950 px-2.5 py-1.5 rounded-xl border border-slate-850 flex items-center justify-between gap-2.5">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className="relative shrink-0">
                            <span className="text-base">👤</span>
                            {m.isOnline && (
                              <span className="absolute bottom-0 right-0 w-2 h-2 rounded-full bg-emerald-500 border border-slate-950" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <div className="flex gap-1.5 items-center">
                              <h5 className="text-[10.5px] font-black text-slate-200 truncate">{m.name}</h5>
                              <span className={`text-[8px] font-mono px-1 py-0.1 rounded shrink-0 ${
                                m.role === 'OWNER' ? 'bg-red-500/10 text-red-400 border border-red-500/15' : 'bg-slate-900 text-slate-400'
                              }`}>
                                {m.role}
                              </span>
                            </div>
                            <span className="text-[8px] text-slate-500 font-mono block">Enlisted: {m.joinedAt}</span>
                          </div>
                        </div>

                        {/* Owner commands panel */}
                        <div className="flex items-center gap-1 shrink-0">
                          {m.id !== myId && (
                            <>
                              <button
                                onClick={() => handleKickMember(m.id)}
                                className="text-[8.5px] px-1.5 py-0.5 text-red-400 bg-slate-900 hover:text-red-300 border border-slate-800 hover:border-slate-700 rounded transition-all font-mono"
                              >
                                Kick
                              </button>
                              
                              {m.role === 'MEMBER' ? (
                                <button
                                  onClick={() => handlePromoteMember(m.id)}
                                  className="text-[8.5px] px-1.5 py-0.5 text-teal-400 bg-slate-900 hover:text-teal-300 border border-slate-800 hover:border-slate-700 rounded transition-all font-mono"
                                >
                                  Admin
                                </button>
                              ) : m.role === 'ADMIN' ? (
                                <button
                                  onClick={() => handleDemoteMember(m.id)}
                                  className="text-[8.5px] px-1.5 py-0.5 text-amber-500 bg-slate-900 hover:text-amber-400 border border-slate-800 hover:border-slate-700 rounded transition-all font-mono"
                                >
                                  Demote
                                </button>
                              ) : null}
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* === TAB 4: LOBBY === */}
              {activeTab === 'LOBBY' && (
                <motion.div
                  key="lobby"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-3"
                >
                  <div className="bg-gradient-to-r from-red-500/10 via-amber-500/5 to-transparent p-2.5 rounded-xl border border-amber-500/20 flex flex-col gap-2 items-start justify-between">
                    <div>
                      <h4 className="text-[10px] font-black font-serif text-slate-100 uppercase tracking-wider flex items-center gap-1">
                        <span className="animate-pulse">●</span> Veda Battle Lobby
                      </h4>
                      <p className="text-[8.5px] text-slate-400 leading-snug">Host synchronous online multi-player rounds.</p>
                    </div>

                    <button
                      onClick={botJoinLobby}
                      className="text-[8.5px] px-2 py-1 bg-slate-950 border border-slate-850 hover:border-slate-700 text-amber-500 hover:text-white rounded transition-colors font-mono uppercase tracking-tight"
                    >
                      + Add Target AI Slot
                    </button>
                  </div>

                  {/* Ready State Cards - Redesigned into mobile list-based lines */}
                  <div className="space-y-1.5 max-h-[200px] overflow-y-auto custom-scrollbar">
                    {lobby.participants.map((part) => (
                      <div 
                        key={part.id} 
                        className="bg-slate-950 px-2.5 py-1.5 rounded-lg border border-slate-850/60 flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="text-sm shrink-0">👤</span>
                          <span className="text-[11px] font-bold text-slate-200 truncate">{part.name}</span>
                          {part.id === myId && (
                            <span className="text-[8px] bg-amber-500/10 text-amber-500 px-1 rounded font-mono border border-amber-500/10 shrink-0 uppercase">YOU</span>
                          )}
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 py-0.5">
                          <span className={`text-[8px] px-1.5 py-0.5 rounded font-mono uppercase font-black tracking-wider ${
                            part.isReady ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20' : 'bg-rose-500/15 text-rose-400 border border-rose-500/20'
                          }`}>
                            {part.isReady ? 'RDY' : 'WAIT'}
                          </span>

                          {/* Interactive status toggle for self */}
                          {part.id === myId && (
                            <button
                              onClick={() => handleToggleLobbyReady(part.id)}
                              className="text-[8.5px] px-1.5 py-0.5 bg-slate-900 hover:bg-slate-850 text-slate-300 border border-slate-800 rounded font-mono font-bold uppercase"
                            >
                              Toggle
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Launcher footer - Compacted for mobile */}
                  <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-850 flex items-center justify-between gap-2.5 shadow-inner">
                    <div className="min-w-0">
                      <span className="text-[7.5px] text-slate-500 font-mono block uppercase">Game Type</span>
                      <span className="text-[10px] font-bold text-slate-200 truncate block">Friendly Guild Sparring</span>
                    </div>

                    <button
                      onClick={handleLaunchLobbyMatch}
                      disabled={lobby.status === 'LAUNCHED'}
                      className="px-3 py-1.5 bg-gradient-to-r from-red-500 to-amber-500 hover:from-red-600 font-black text-[9.5px] uppercase tracking-wider text-slate-950 rounded shadow-md transition-all shrink-0 cursor-pointer"
                    >
                      {lobby.status === 'LAUNCHED' ? 'Launching...' : 'Launch'}
                    </button>
                  </div>
                </motion.div>
              )}

              {/* === TAB 5: LEADERBOARD === */}
              {activeTab === 'LEADERBOARD' && (
                <motion.div
                  key="leader"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-3 font-sans"
                >
                  <h4 className="text-[10px] font-bold font-mono text-amber-500 uppercase tracking-wider">Global Server Guild Rankings</h4>
                  
                  {/* Sized beautifully for smartphone constraints avoiding broken table grids */}
                  <div className="space-y-1.5 max-h-[300px] overflow-y-auto custom-scrollbar">
                    {[...allGuildsList].sort((a,b) => b.points - a.points).map((g, idx) => (
                      <div 
                        key={g.id} 
                        className="bg-slate-950 px-2.5 py-2 rounded-xl border border-slate-850 flex items-center justify-between gap-2.5"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-amber-500 font-black text-[11px] shrink-0 w-3.5 text-center">#{idx + 1}</span>
                          <span className="text-base shrink-0">{g.logo}</span>
                          <div className="min-w-0">
                            <span className="text-[11px] font-serif font-black text-slate-200 truncate block">
                              [{g.tag}] {g.name}
                            </span>
                            <span className="text-[8px] text-slate-500 font-mono block">
                              {g.matchesPlayed} games • {g.winRate}% win
                            </span>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <span className="text-[11px] font-bold font-mono text-amber-400 block">{g.points} pts</span>
                          <span className="text-[8px] text-emerald-400 font-mono font-bold">+{g.totalWins} wins</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

            </AnimatePresence>
          </div>
        </div>
      )}
    </div>
  );
}
