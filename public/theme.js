// Applique le thème avant le premier affichage, pour éviter un éclair clair en mode sombre.
(function () {
  var choix = null;
  try { choix = localStorage.getItem('faz.theme'); } catch (e) { /* stockage indisponible */ }
  var sombre = choix === 'sombre' || (choix !== 'clair' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.dataset.theme = sombre ? 'sombre' : 'clair';
})();
