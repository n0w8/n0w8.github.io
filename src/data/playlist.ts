// Die Spotify-Playlist, die in jedem Artikel steht (PlaylistBox.astro).
// EINZIGE Stelle fuer Name und Kennung: kommt 2028 eine neue Playlist oder ein
// neuer Name, nur name und spotifyId hier aendern. Die Kennung ist der Teil
// hinter /playlist/ in der Spotify-Adresse. Die Zahl der Songs steht bewusst
// nirgends, sie aendert sich laufend.
const name = 'Viking Music 2027';
const spotifyId = '1JmBLBvTq7lzPkbK1QPpUZ';

export const playlist = {
  name,
  spotifyId,
  spotifyUrl: `https://open.spotify.com/playlist/${spotifyId}`,
  spotifyEmbed: `https://open.spotify.com/embed/playlist/${spotifyId}?utm_source=nordweg`,
};
