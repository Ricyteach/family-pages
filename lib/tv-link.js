/*
  SETTINGS FOR PLAYING ON A CHROMECAST

  After registering the game at https://cast.google.com/publish, paste the
  application ID between the quotation marks. Until then, phones simply do not
  show the "Put the game on the TV" button, and everything else still works.
*/
window.TV_LINK = {
  castAppId: "",
  castChannel: "urn:x-cast:org.teachey.games",
  roomPrefix: "teachey-games-tv-"
};
/* Connection options. "?local=9000" uses a test server on this computer only. */
window.TV_LINK.peerOptions = function () {
  var m = /[?&]local=(\d+)/.exec(location.search);
  return m && /^(localhost|127\.0\.0\.1)$/.test(location.hostname)
    ? { host: "localhost", port: +m[1], path: "/", secure: false, config: { iceServers: [] } } : {};
};
