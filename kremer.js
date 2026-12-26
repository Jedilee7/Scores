/* Connects the scoresheets to your own Firebase project (replaces the Claude-hosted database). */
(function () {
  var APP = document.documentElement.getAttribute('data-app');
  firebase.initializeApp({
    apiKey: "AIzaSyAKnzbpLtWRNnlKIRRGDXlheR6VzyBjy9I",
    authDomain: "kremer-scores.firebaseapp.com",
    projectId: "kremer-scores",
    storageBucket: "kremer-scores.firebasestorage.app",
    messagingSenderId: "262451354998",
    appId: "1:262451354998:web:5df3c1ec8604f8b125ae57"
  });
  var auth = firebase.auth(), fs = firebase.firestore();
  var root = 'apps/' + APP + '/';
  var db = {
    doc: function (p) { return fs.doc(root + p); },
    collection: function (p) { return fs.collection(root + p); }
  };
  /* people without a Google sign-in get a quiet ID for their own phone, so they can score their own games */
  var ready = new Promise(function (res) {
    var off = auth.onAuthStateChanged(function (u) {
      off();
      if (u) { window.kremerGuest = !!u.isAnonymous; res(u); return; }
      auth.signInAnonymously().then(function (c) { window.kremerGuest = true; res(c.user); }, function () { res(null); });
    });
  });

  /* only scorekeeper accounts may write; Firestore rules decide who that is */
  function checkOwner(u) {
    if (!u) return Promise.resolve(false);
    if (u.isAnonymous) return Promise.resolve(true);
    var key = 'kremer-owner-' + u.uid;
    try { if (localStorage.getItem(key)) return Promise.resolve(true); } catch (e) {}
    return fs.doc(root + 'scorers/' + u.uid).set({ at: Date.now() }).then(function () {
      try { localStorage.setItem(key, '1'); } catch (e) {}
      return true;
    }, function () { return false; });
  }
  var user = {
    isOwner: function () { return ready.then(checkOwner); },
    id: function () { return ready.then(function (u) { return u ? u.uid : null; }); }
  };
  window.claude = { use: function (name) { return Promise.resolve(name === 'db' ? db : user); } };

  /* sign-in bar at the bottom of the page, hidden on the live display */
  ready.then(function (x) {
    var u = x && !x.isAnonymous ? x : null;
    var bar = document.createElement('div'); bar.id = 'authbar';
    var link = document.createElement('a'); link.href = './'; link.textContent = 'All scoresheets';
    var btn = document.createElement('button'); btn.type = 'button';
    btn.textContent = u ? 'Sign out' : 'Scorekeeper sign in';
    var msg = document.createElement('span');
    btn.addEventListener('click', function () {
      if (u) { auth.signOut().then(function () { location.reload(); }); return; }
      auth.signInWithPopup(new firebase.auth.GoogleAuthProvider()).then(function () { location.reload(); },
        function (e) { msg.textContent = 'Sign in did not work (' + e.code + ')'; });
    });
    bar.appendChild(link); bar.appendChild(btn); bar.appendChild(msg);
    document.body.appendChild(bar);
    if (u) checkOwner(u).then(function (mine) { if (!mine) msg.textContent = 'This account can only watch.'; });
  });
})();
