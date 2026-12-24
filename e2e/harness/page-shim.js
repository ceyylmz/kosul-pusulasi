// Sayfa tarafı: content.js'in kullandığı chrome.runtime parçaları.
window.chrome = Object.assign(window.chrome || {}, {
  runtime: {
    sendMessage: async () => {},
    onMessage: { addListener: (f) => { window.__onMessage = f; } },
  },
});
