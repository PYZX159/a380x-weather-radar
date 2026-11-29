(function () {
  var base = '/Pages/VCockpit/Instruments/A380X/ND/';
  function load(file) {
    var script = document.createElement('script');
    script.src = base + file;
    script.onerror = function () { console.error('[A380X WX] Failed to load ' + file); };
    document.head.appendChild(script);
  }
  fetch(base + 'EasonOans/presence.json').then(function (res) {
    if (!res.ok) return null;
    return res.json();
  }).then(function (info) {
    load(info && info.provider === 'msfs-oans' && info.bridge === 1 ? 'nd.js' : 'EasonWx/weather-only.js');
  }, function () { load('EasonWx/weather-only.js'); });
})();
