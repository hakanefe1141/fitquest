import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Alert, AppState, ActivityIndicator, Image, Linking, NativeModules,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { FontAwesome5 } from '@expo/vector-icons';
import * as WebBrowser from 'expo-web-browser';
import * as Crypto from 'expo-crypto';

const AppleMusic = NativeModules.RNAppleMusic;

const SPOTIFY_CLIENT_ID = '196f71b759954c8a8fa10510329dc151';
const REDIRECT_URI = 'fitquest://callback';
// 'streaming' kaldırıldı — Connect API için gerekli değil, 403'e yol açıyordu
const SCOPES = 'playlist-read-private playlist-read-collaborative user-library-read user-read-playback-state user-modify-playback-state user-read-currently-playing';

const C = {
  bg: '#0F0F1A', card: '#1A1A2E', accent: '#6C63FF',
  green: '#1DB954', apple: '#FC3C44', text: '#FFF', sub: '#AAA',
};

// PKCE
function generateVerifier(len = 64) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-._~';
  let s = '';
  for (let i = 0; i < len; i++) s += chars[Math.floor(Math.random() * chars.length)];
  return s;
}
async function generateChallenge(verifier) {
  const digest = await Crypto.digestStringAsync(
    Crypto.CryptoDigestAlgorithm.SHA256, verifier,
    { encoding: Crypto.CryptoEncoding.BASE64 }
  );
  return digest.replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

export default function MusicScreen() {
  const [mode, setMode] = useState('spotify');

  // Spotify state
  const [token, setToken] = useState(null);
  const [playlists, setPlaylists] = useState([]);
  const [loadingPl, setLoadingPl] = useState(false);
  const [selectedPl, setSelectedPl] = useState(null);
  const [tracks, setTracks] = useState([]);
  const [loadingTracks, setLoadingTracks] = useState(false);
  const [nowPlaying, setNowPlaying] = useState(null);
  const [connectPending, setConnectPending] = useState(null);
  const tokenRef = useRef(null);
  const pollRef = useRef(null);

  // Apple Music state
  const [amAuth, setAmAuth] = useState('notDetermined'); // 'notDetermined' | 'authorized' | 'denied'
  const [amPlaylists, setAmPlaylists] = useState([]);
  const [amSelectedPl, setAmSelectedPl] = useState(null);
  const [amTracks, setAmTracks] = useState([]);
  const [amLoadingPl, setAmLoadingPl] = useState(false);
  const [amLoadingTracks, setAmLoadingTracks] = useState(false);
  const [amNowPlaying, setAmNowPlaying] = useState(null); // { title, artist, id, paused }
  const amAvailable = !!AppleMusic;

  // AppState: kullanıcı Spotify'dan geri döndüğünde Connect ile çal
  useEffect(() => {
    const sub = AppState.addEventListener('change', async (state) => {
      if (state === 'active' && connectPending) {
        const track = connectPending;
        setConnectPending(null);
        await playViaConnect(track);
      }
    });
    return () => sub.remove();
  }, [connectPending]);

  useEffect(() => { tokenRef.current = token; }, [token]);

  // Spotify'da şu an çalanı çek
  async function fetchCurrentlyPlaying(t) {
    const tk = t || tokenRef.current;
    if (!tk) return;
    try {
      const res = await fetch('https://api.spotify.com/v1/me/player/currently-playing', {
        headers: { Authorization: `Bearer ${tk}` },
      });
      if (res.status === 204 || res.status === 401) return; // boş veya expired
      if (!res.ok) return;
      const data = await res.json();
      if (data?.item) {
        setNowPlaying({
          name: data.item.name,
          artist: data.item.artists?.[0]?.name || '',
          id: data.item.id,
          albumArt: data.item.album?.images?.[0]?.url || null,
          paused: !data.is_playing,
        });
      }
    } catch {}
  }

  // Token gelince hemen çek, sonra 5 saniyede bir polling yap
  useEffect(() => {
    if (token) {
      fetchCurrentlyPlaying(token);
      pollRef.current = setInterval(() => fetchCurrentlyPlaying(), 5000);
    } else {
      clearInterval(pollRef.current);
    }
    return () => clearInterval(pollRef.current);
  }, [token]);

  // Apple Music: tab açılınca mevcut izin durumunu oku
  useEffect(() => {
    if (mode === 'apple' && amAvailable) {
      AppleMusic.getAuthorizationStatus().then(status => {
        setAmAuth(status);
        if (status === 'authorized' && amPlaylists.length === 0) fetchAmPlaylists();
      }).catch(() => {});
    }
  }, [mode]);

  // ── Apple Music fonksiyonları ──────────────────────────────
  async function requestAmAuth() {
    if (!amAvailable) { Alert.alert('Desteklenmiyor', 'Apple Music modülü henüz yüklenmedi. Yeniden build alın.'); return; }
    try {
      const status = await AppleMusic.requestAuthorization();
      setAmAuth(status);
      if (status === 'authorized') fetchAmPlaylists();
      else if (status === 'denied') Alert.alert('İzin Verilmedi', 'Ayarlar > Gizlilik > Medya ve Apple Music bölümünden izin ver.');
    } catch (e) { Alert.alert('Hata', e.message); }
  }

  async function fetchAmPlaylists() {
    setAmLoadingPl(true);
    try {
      const list = await AppleMusic.getPlaylists();
      setAmPlaylists(list || []);
    } catch (e) { Alert.alert('Liste yüklenemedi', e.message); }
    setAmLoadingPl(false);
  }

  async function openAmPlaylist(pl) {
    setAmSelectedPl(pl);
    setAmTracks([]);
    setAmLoadingTracks(true);
    try {
      const list = await AppleMusic.getPlaylistTracks(pl.id);
      setAmTracks(list || []);
    } catch (e) { Alert.alert('Şarkılar yüklenemedi', e.message); }
    setAmLoadingTracks(false);
  }

  function tapAmTrack(track) {
    AppleMusic.playTrack(track.id);
    setAmNowPlaying({ title: track.title, artist: track.artist, id: track.id, paused: false });
  }

  function toggleAmPause() {
    if (!amNowPlaying) return;
    if (amNowPlaying.paused) {
      AppleMusic.resumePlayback();
      setAmNowPlaying(p => ({ ...p, paused: false }));
    } else {
      AppleMusic.pausePlayback();
      setAmNowPlaying(p => ({ ...p, paused: true }));
    }
  }

  function amNext() { AppleMusic.nextTrack(); }
  function amPrev() { AppleMusic.previousTrack(); }

  // ── Spotify OAuth (PKCE) ─────────────────────────────────
  async function loginSpotify() {
    try {
      const verifier = generateVerifier();
      const challenge = await generateChallenge(verifier);
      const params = new URLSearchParams({
        client_id: SPOTIFY_CLIENT_ID,
        response_type: 'code',
        redirect_uri: REDIRECT_URI,
        scope: SCOPES,
        code_challenge_method: 'S256',
        code_challenge: challenge,
      });
      const result = await WebBrowser.openAuthSessionAsync(
        `https://accounts.spotify.com/authorize?${params}`,
        REDIRECT_URI
      );
      if (result.type !== 'success') return;
      const code = new URL(result.url).searchParams.get('code');
      if (!code) { Alert.alert('Giriş başarısız', 'Kod alınamadı.'); return; }

      const tokenRes = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: SPOTIFY_CLIENT_ID,
          grant_type: 'authorization_code',
          code,
          redirect_uri: REDIRECT_URI,
          code_verifier: verifier,
        }).toString(),
      });
      const data = await tokenRes.json();
      if (data.access_token) {
        setToken(data.access_token);
        fetchPlaylists(data.access_token);
      } else {
        Alert.alert('Token hatası', data.error_description || 'Tekrar dene.');
      }
    } catch (e) {
      Alert.alert('Hata', e.message);
    }
  }

  async function fetchPlaylists(t) {
    setLoadingPl(true);
    try {
      const res = await fetch('https://api.spotify.com/v1/me/playlists?limit=50', {
        headers: { Authorization: `Bearer ${t || token}` },
      });
      const data = await res.json();
      if (!res.ok) { Alert.alert('Hata', data?.error?.message || `${res.status}`); setLoadingPl(false); return; }
      setPlaylists(data.items?.filter(Boolean) || []);
    } catch (e) { Alert.alert('Liste yüklenemedi', e.message); }
    setLoadingPl(false);
  }

  async function openPlaylist(pl) {
    setSelectedPl(pl);
    setTracks([]);
    setLoadingTracks(true);
    try {
      let all = [];
      let url = `https://api.spotify.com/v1/playlists/${pl.id}/tracks?limit=50`;
      while (url && all.length < 100) {
        const res = await fetch(url, { headers: { Authorization: `Bearer ${token}` } });
        const data = await res.json();
        if (!res.ok) {
          if (res.status === 401) { Alert.alert('Oturum doldu', 'Tekrar giriş yap.'); setToken(null); setSelectedPl(null); }
          else Alert.alert('Spotify hatası', data?.error?.message || `${res.status}`);
          setLoadingTracks(false); return;
        }
        const batch = (data.items || []).map(i => i.track).filter(t => t?.id);
        all = [...all, ...batch];
        url = data.next;
      }
      setTracks(all);
    } catch (e) { Alert.alert('Şarkılar yüklenemedi', e.message); }
    setLoadingTracks(false);
  }

  // Spotify Connect ile tam şarkı çal (Spotify arka planda çalışır)
  async function playViaConnect(track) {
    const t = tokenRef.current || token;
    if (!t) return false;
    try {
      const devRes = await fetch('https://api.spotify.com/v1/me/player/devices', {
        headers: { Authorization: `Bearer ${t}` },
      });
      if (!devRes.ok) return false;
      const { devices = [] } = await devRes.json();
      const device = devices.find(d => d.is_active) || devices[0];
      if (!device) return false;

      const playRes = await fetch(
        `https://api.spotify.com/v1/me/player/play?device_id=${device.id}`,
        {
          method: 'PUT',
          headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' },
          body: JSON.stringify({ uris: [`spotify:track:${track.id}`] }),
        }
      );
      if (playRes.ok || playRes.status === 204) {
        setNowPlaying({ name: track.name, artist: track.artists?.[0]?.name || '', id: track.id, paused: false });
        return true;
      }
    } catch {}
    return false;
  }

  async function tapTrack(track) {
    const ok = await playViaConnect(track);
    if (ok) return;
    setConnectPending(track);
    Linking.openURL(`spotify:track:${track.id}`);
  }

  async function toggleSpotifyPause() {
    if (!token) return;
    try {
      if (nowPlaying?.paused) {
        await fetch('https://api.spotify.com/v1/me/player/play', { method: 'PUT', headers: { Authorization: `Bearer ${token}` } });
        setNowPlaying(p => ({ ...p, paused: false }));
      } else {
        await fetch('https://api.spotify.com/v1/me/player/pause', { method: 'PUT', headers: { Authorization: `Bearer ${token}` } });
        setNowPlaying(p => ({ ...p, paused: true }));
      }
    } catch {}
  }

  async function spotifyNext() {
    try {
      await fetch('https://api.spotify.com/v1/me/player/next', { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
      setTimeout(() => fetchCurrentlyPlaying(), 800);
    } catch {}
  }

  async function spotifyPrev() {
    try {
      await fetch('https://api.spotify.com/v1/me/player/previous', { method: 'POST', headers: { Authorization: `Bearer ${token}` } });
      setTimeout(() => fetchCurrentlyPlaying(), 800);
    } catch {}
  }

  return (
    <View style={s.screen}>
      <LinearGradient colors={['#0F0F1A', '#0A0A14']} style={StyleSheet.absoluteFill} />

      <LinearGradient colors={['#1A1A2E', '#0F0F1A']} style={s.header}>
        <Text style={s.headerEmoji}>🎵</Text>
        <Text style={s.headerTitle}>Müzik</Text>
        <Text style={s.headerSub}>Antrenman motivasyonun</Text>
      </LinearGradient>

      <View style={s.modeSwitcher}>
        <TouchableOpacity style={[s.modeBtn, mode === 'spotify' && s.modeBtnActive]} onPress={() => setMode('spotify')}>
          <FontAwesome5 name="spotify" size={16} color={mode === 'spotify' ? C.green : '#555'} brand />
          <Text style={[s.modeBtnText, mode === 'spotify' && { color: C.green }]}>Spotify</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[s.modeBtn, mode === 'apple' && s.modeBtnActive]} onPress={() => setMode('apple')}>
          <FontAwesome5 name="apple" size={16} color={mode === 'apple' ? C.apple : '#555'} brand />
          <Text style={[s.modeBtnText, mode === 'apple' && { color: C.apple }]}>Apple Music</Text>
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 160 }}>

        {/* ══ SPOTIFY ══ */}
        {mode === 'spotify' && (
          <View style={s.content}>

            {!token && (
              <View style={s.loginCard}>
                <View style={s.spotifyLogoWrap}>
                  <FontAwesome5 name="spotify" size={72} color={C.green} brand />
                </View>
                <Text style={s.loginTitle}>Spotify ile Bağlan</Text>
                <Text style={s.loginSub}>Kendi listelerini gör ve tam şarkıları uygulama içinden kontrol et</Text>
                <TouchableOpacity onPress={loginSpotify} activeOpacity={0.85}>
                  <LinearGradient colors={['#1DB954', '#17a348']} style={s.loginBtn}>
                    <FontAwesome5 name="spotify" size={20} color="#FFF" brand />
                    <Text style={s.loginBtnText}>Spotify ile Giriş Yap</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            )}

            {token && (
              <>
                <View style={s.connectedBar}>
                  <View style={s.greenDot} />
                  <Text style={s.connectedText}>Spotify bağlandı</Text>
                  <TouchableOpacity onPress={() => { setToken(null); setPlaylists([]); setSelectedPl(null); setTracks([]); setNowPlaying(null); }}>
                    <Text style={s.disconnectText}>Çıkış</Text>
                  </TouchableOpacity>
                </View>

                {connectPending && (
                  <View style={s.pendingBanner}>
                    <ActivityIndicator color={C.green} size="small" />
                    <Text style={s.pendingText}>Spotify açılıyor, geri dönünce çalacak…</Text>
                  </View>
                )}

                {/* Playlist listesi */}
                {!selectedPl && (
                  <>
                    {loadingPl && <ActivityIndicator color={C.green} size="large" style={{ marginTop: 40 }} />}
                    {!loadingPl && playlists.map(pl => (
                      <TouchableOpacity key={pl.id} style={s.plRow} onPress={() => openPlaylist(pl)} activeOpacity={0.8}>
                        {pl.images?.[0]?.url
                          ? <Image source={{ uri: pl.images[0].url }} style={s.plThumb} />
                          : <View style={[s.plThumb, s.plThumbEmpty]}><Ionicons name="musical-notes" size={22} color={C.sub} /></View>
                        }
                        <View style={{ flex: 1 }}>
                          <Text style={s.plName} numberOfLines={1}>{pl.name}</Text>
                          <Text style={s.plCount}>{pl.tracks?.total || 0} parça</Text>
                        </View>
                        <Ionicons name="chevron-forward" size={18} color={C.sub} />
                      </TouchableOpacity>
                    ))}
                    {!loadingPl && playlists.length === 0 && <Text style={s.empty}>Playlist bulunamadı</Text>}
                  </>
                )}

                {/* Track listesi */}
                {selectedPl && (
                  <>
                    <TouchableOpacity style={s.backRow} onPress={() => { setSelectedPl(null); setTracks([]); }}>
                      <Ionicons name="chevron-back" size={20} color={C.green} />
                      <Text style={s.backText}>{selectedPl.name}</Text>
                    </TouchableOpacity>

                    {loadingTracks && <ActivityIndicator color={C.green} size="large" style={{ marginTop: 40 }} />}
                    {!loadingTracks && tracks.length === 0 && <Text style={s.empty}>Şarkı bulunamadı</Text>}

                    {!loadingTracks && tracks.map((track, idx) => {
                      const isActive = nowPlaying?.id === track.id;
                      return (
                        <TouchableOpacity
                          key={track.id + idx}
                          style={[s.trackRow, isActive && s.trackRowSpotify]}
                          onPress={() => tapTrack(track)}
                          activeOpacity={0.7}
                        >
                          {track.album?.images?.[0]?.url
                            ? <Image source={{ uri: track.album.images[0].url }} style={s.albumThumb} />
                            : <View style={[s.albumThumb, s.albumThumbEmpty]}><Ionicons name="musical-note" size={14} color={C.sub} /></View>
                          }
                          <View style={{ flex: 1 }}>
                            <Text style={[s.trackTitle, isActive && { color: C.green }]} numberOfLines={1}>{track.name}</Text>
                            <Text style={s.trackArtist} numberOfLines={1}>{track.artists?.[0]?.name}</Text>
                          </View>
                          {isActive
                            ? <Ionicons name={nowPlaying.paused ? 'play-circle' : 'pause-circle'} size={28} color={C.green} onPress={toggleSpotifyPause} />
                            : <Ionicons name="play-circle-outline" size={24} color={C.sub} />
                          }
                        </TouchableOpacity>
                      );
                    })}
                  </>
                )}
              </>
            )}
          </View>
        )}

        {/* ══ APPLE MUSIC ══ */}
        {mode === 'apple' && (
          <View style={s.content}>

            {/* İzin verilmemiş */}
            {amAuth !== 'authorized' && (
              <View style={s.loginCard}>
                <View style={s.appleLogoWrap}>
                  <FontAwesome5 name="apple" size={72} color="#FFF" brand />
                  <View style={s.appleMusicBadge}>
                    <Text style={s.appleMusicBadgeText}>Music</Text>
                  </View>
                </View>
                <Text style={s.loginTitle}>Apple Music Kütüphanesi</Text>
                <Text style={s.loginSub}>
                  {amAuth === 'denied'
                    ? 'Erişim reddedildi. Ayarlar > Gizlilik > Medya ve Apple Music bölümünden izin ver.'
                    : 'Kütüphanendeki tüm çalma listelerini görmek ve şarkıları çalmak için izin ver.'}
                </Text>
                {amAuth !== 'denied' && (
                  <TouchableOpacity onPress={requestAmAuth} activeOpacity={0.85}>
                    <LinearGradient colors={['#FC3C44', '#C0362C']} style={s.loginBtn}>
                      <FontAwesome5 name="apple" size={20} color="#FFF" brand />
                      <Text style={s.loginBtnText}>Müzik Kütüphanesine Bağlan</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                )}
                {amAuth === 'denied' && (
                  <TouchableOpacity onPress={() => Linking.openURL('app-settings:')} activeOpacity={0.85}>
                    <LinearGradient colors={['#444', '#333']} style={s.loginBtn}>
                      <Ionicons name="settings-outline" size={18} color="#FFF" />
                      <Text style={s.loginBtnText}>Ayarları Aç</Text>
                    </LinearGradient>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* Yetkili — playlist listesi */}
            {amAuth === 'authorized' && !amSelectedPl && (
              <>
                <View style={s.connectedBar}>
                  <FontAwesome5 name="apple" size={14} color={C.apple} brand />
                  <Text style={[s.connectedText, { color: C.apple }]}>Apple Music bağlandı</Text>
                  <TouchableOpacity onPress={fetchAmPlaylists}>
                    <Ionicons name="refresh" size={16} color={C.sub} />
                  </TouchableOpacity>
                </View>

                {amLoadingPl && <ActivityIndicator color={C.apple} size="large" style={{ marginTop: 40 }} />}

                {!amLoadingPl && amPlaylists.map(pl => (
                  <TouchableOpacity key={pl.id} style={s.plRow} onPress={() => openAmPlaylist(pl)} activeOpacity={0.8}>
                    <View style={[s.plThumb, s.plThumbEmpty, { backgroundColor: '#2A1A1A' }]}>
                      <FontAwesome5 name="apple" size={22} color={C.apple} brand />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={s.plName} numberOfLines={1}>{pl.name}</Text>
                      <Text style={s.plCount}>{pl.count} parça</Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color={C.sub} />
                  </TouchableOpacity>
                ))}

                {!amLoadingPl && amPlaylists.length === 0 && (
                  <Text style={s.empty}>Çalma listesi bulunamadı. Apple Music kütüphanende liste oluştur.</Text>
                )}
              </>
            )}

            {/* Yetkili — track listesi */}
            {amAuth === 'authorized' && amSelectedPl && (
              <>
                <TouchableOpacity style={s.backRow} onPress={() => { setAmSelectedPl(null); setAmTracks([]); }}>
                  <Ionicons name="chevron-back" size={20} color={C.apple} />
                  <Text style={[s.backText, { color: C.apple }]}>{amSelectedPl.name}</Text>
                </TouchableOpacity>

                {amLoadingTracks && <ActivityIndicator color={C.apple} size="large" style={{ marginTop: 40 }} />}
                {!amLoadingTracks && amTracks.length === 0 && <Text style={s.empty}>Bu listede şarkı yok</Text>}

                {!amLoadingTracks && amTracks.map((track, idx) => {
                  const isActive = amNowPlaying?.id === track.id;
                  return (
                    <TouchableOpacity
                      key={track.id + idx}
                      style={[s.trackRow, isActive && s.trackRowApple]}
                      onPress={() => tapAmTrack(track)}
                      activeOpacity={0.7}
                    >
                      <View style={[s.albumThumb, s.albumThumbEmpty, { backgroundColor: '#2A1A1A' }]}>
                        <FontAwesome5 name="apple" size={14} color={C.apple} brand />
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text style={[s.trackTitle, isActive && { color: C.apple }]} numberOfLines={1}>{track.title}</Text>
                        <Text style={s.trackArtist} numberOfLines={1}>{track.artist}</Text>
                      </View>
                      {isActive
                        ? <Ionicons name={amNowPlaying.paused ? 'play-circle' : 'pause-circle'} size={28} color={C.apple} onPress={toggleAmPause} />
                        : <Ionicons name="play-circle-outline" size={24} color={C.sub} />
                      }
                    </TouchableOpacity>
                  );
                })}
              </>
            )}

          </View>
        )}
      </ScrollView>

      {/* Mini Player — Apple Music */}
      {amNowPlaying && mode === 'apple' && (
        <View style={s.mini}>
          <LinearGradient colors={['#2A0A0A', '#1A0808']} style={s.miniInner}>
            <View style={s.miniLeft}>
              <FontAwesome5 name="apple" size={24} color={C.apple} brand />
              <View style={{ flex: 1 }}>
                <Text style={[s.miniTitle, { color: C.apple }]} numberOfLines={1}>{amNowPlaying.title}</Text>
                <Text style={s.miniSub} numberOfLines={1}>{amNowPlaying.artist}</Text>
              </View>
            </View>
            <View style={s.miniControls}>
              <TouchableOpacity style={s.miniBtn} onPress={amPrev}>
                <Ionicons name="play-skip-back" size={20} color={C.text} />
              </TouchableOpacity>
              <TouchableOpacity style={[s.miniPlay, { backgroundColor: C.apple }]} onPress={toggleAmPause}>
                <Ionicons name={amNowPlaying.paused ? 'play' : 'pause'} size={22} color="#FFF" />
              </TouchableOpacity>
              <TouchableOpacity style={s.miniBtn} onPress={amNext}>
                <Ionicons name="play-skip-forward" size={20} color={C.text} />
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </View>
      )}

      {/* Mini Player — Spotify */}
      {nowPlaying && mode === 'spotify' && (
        <View style={s.mini}>
          <LinearGradient colors={['#0D2010', '#1A2E1A']} style={s.miniInner}>
            <View style={s.miniLeft}>
              {nowPlaying.albumArt
                ? <Image source={{ uri: nowPlaying.albumArt }} style={s.miniAlbumArt} />
                : <FontAwesome5 name="spotify" size={24} color={C.green} brand />
              }
              <View style={{ flex: 1 }}>
                <Text style={[s.miniTitle, { color: C.green }]} numberOfLines={1}>{nowPlaying.name}</Text>
                <Text style={s.miniSub} numberOfLines={1}>{nowPlaying.artist}</Text>
              </View>
            </View>
            <View style={s.miniControls}>
              <TouchableOpacity style={s.miniBtn} onPress={spotifyPrev}>
                <Ionicons name="play-skip-back" size={20} color={C.text} />
              </TouchableOpacity>
              <TouchableOpacity style={[s.miniPlay, { backgroundColor: C.green }]} onPress={toggleSpotifyPause}>
                <Ionicons name={nowPlaying.paused ? 'play' : 'pause'} size={22} color="#FFF" />
              </TouchableOpacity>
              <TouchableOpacity style={s.miniBtn} onPress={spotifyNext}>
                <Ionicons name="play-skip-forward" size={20} color={C.text} />
              </TouchableOpacity>
            </View>
          </LinearGradient>
        </View>
      )}
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  header: { paddingTop: 56, paddingBottom: 20, alignItems: 'center' },
  headerEmoji: { fontSize: 40, marginBottom: 6 },
  headerTitle: { color: C.text, fontSize: 26, fontWeight: '900', marginBottom: 4 },
  headerSub: { color: C.sub, fontSize: 13 },

  modeSwitcher: { flexDirection: 'row', marginHorizontal: 16, marginBottom: 4, backgroundColor: C.card, borderRadius: 16, padding: 4, marginTop: 8 },
  modeBtn: { flex: 1, paddingVertical: 10, alignItems: 'center', borderRadius: 13, flexDirection: 'row', justifyContent: 'center', gap: 6 },
  modeBtnActive: { backgroundColor: '#252540' },
  modeBtnText: { color: C.sub, fontSize: 14, fontWeight: '700' },

  content: { padding: 16, paddingTop: 12 },

  trackRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)' },
  trackRowSpotify: { backgroundColor: 'rgba(29,185,84,0.08)', borderRadius: 12, paddingHorizontal: 8, marginHorizontal: -8 },
  trackRowApple: { backgroundColor: 'rgba(252,60,68,0.08)', borderRadius: 12, paddingHorizontal: 8, marginHorizontal: -8 },
  trackTitle: { color: C.text, fontSize: 14, fontWeight: '700', marginBottom: 2 },
  trackArtist: { color: C.sub, fontSize: 12 },

  // Spotify login
  loginCard: { alignItems: 'center', paddingVertical: 40 },
  loginTitle: { color: C.text, fontSize: 22, fontWeight: '900', marginBottom: 8 },
  loginSub: { color: C.sub, fontSize: 14, textAlign: 'center', marginBottom: 28, lineHeight: 20, paddingHorizontal: 20 },
  loginBtn: { flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: 50, paddingVertical: 16, paddingHorizontal: 32 },
  loginBtnText: { color: C.text, fontSize: 16, fontWeight: '800' },

  spotifyLogoWrap: { marginBottom: 16, alignItems: 'center' },
  appleLogoWrap: { marginBottom: 16, alignItems: 'center', position: 'relative' },
  appleMusicBadge: { backgroundColor: C.apple, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 3, marginTop: 6 },
  appleMusicBadgeText: { color: '#FFF', fontSize: 13, fontWeight: '800', letterSpacing: 1 },
  comingSoonCard: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 24, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 12, padding: 14, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  comingSoonText: { color: C.sub, fontSize: 12, flex: 1, lineHeight: 18 },

  // Spotify connected
  connectedBar: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 16, backgroundColor: 'rgba(29,185,84,0.1)', borderRadius: 12, padding: 12, borderWidth: 1, borderColor: 'rgba(29,185,84,0.3)' },
  greenDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: C.green },
  connectedText: { color: C.green, fontSize: 13, fontWeight: '700', flex: 1 },
  disconnectText: { color: C.sub, fontSize: 12 },

  pendingBanner: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: 'rgba(29,185,84,0.1)', borderRadius: 12, padding: 12, marginBottom: 12, borderWidth: 1, borderColor: 'rgba(29,185,84,0.3)' },
  pendingText: { color: C.green, fontSize: 13, flex: 1 },

  // Spotify playlist row
  plRow: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: C.card, borderRadius: 14, padding: 12, marginBottom: 8 },
  plThumb: { width: 56, height: 56, borderRadius: 10 },
  plThumbEmpty: { backgroundColor: '#2A2A3E', alignItems: 'center', justifyContent: 'center' },
  plName: { color: C.text, fontSize: 15, fontWeight: '800', marginBottom: 2 },
  plCount: { color: C.sub, fontSize: 12 },

  empty: { color: C.sub, textAlign: 'center', marginTop: 40 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 16, paddingVertical: 8 },
  backText: { color: C.green, fontSize: 16, fontWeight: '800', flex: 1 },

  albumThumb: { width: 44, height: 44, borderRadius: 8 },
  albumThumbEmpty: { backgroundColor: '#2A2A3E', alignItems: 'center', justifyContent: 'center' },

  // Mini player
  mini: { position: 'absolute', bottom: 0, left: 0, right: 0 },
  miniInner: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 14, paddingBottom: 24, gap: 12, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' },
  miniLeft: { flexDirection: 'row', alignItems: 'center', gap: 10, flex: 1 },
  miniTitle: { color: C.text, fontSize: 14, fontWeight: '700', marginBottom: 2 },
  miniSub: { color: C.sub, fontSize: 12 },
  miniControls: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  miniAlbumArt: { width: 40, height: 40, borderRadius: 6 },
  miniBtn: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center' },
  miniPlay: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.accent, alignItems: 'center', justifyContent: 'center' },
});
