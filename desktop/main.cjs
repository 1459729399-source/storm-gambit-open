const { app, BrowserWindow, protocol, net, Menu } = require('electron')
const path = require('node:path')
const { pathToFileURL } = require('node:url')
const root = path.join(__dirname, '..', 'dist')
app.setName('Storm Gambit Open 0.6.1')
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'storm',
    privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true },
  },
])
// One writer owns a player profile. Opening the shortcut again should
// bring the active run to the front without starting another autosave loop.
if (!app.requestSingleInstanceLock()) {
  app.quit()
} else {
  const testing = process.argv.includes('--smoke-test')
  let window
  app.on('second-instance', () => {
    if (testing || !window || window.isDestroyed()) return
    if (window.isMinimized()) window.restore()
    if (!window.isVisible()) window.show()
    window.focus()
  })
  app.whenReady().then(() => {
    protocol.handle('storm', (req) => {
      const url = new URL(req.url)
      const loc = path.resolve(root, '.' + decodeURIComponent(url.pathname))
      if (url.hostname !== 'game' || !loc.startsWith(root + path.sep))
        return new Response('Missing', { status: 404 })
      return net.fetch(pathToFileURL(loc).href)
    })
    Menu.setApplicationMenu(null)
    window = new BrowserWindow({
      title: '暴雨弈局开源版 0.6.1',
      width: 1440,
      height: 810,
      minWidth: 1024,
      minHeight: 576,
      useContentSize: true,
      show: false,
      backgroundColor: '#101719',
      webPreferences: {
        backgroundThrottling: !testing,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        webSecurity: true,
        autoplayPolicy: 'user-gesture-required',
      },
    })
    window.setContentSize(1440, 810)
    window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
    window.webContents.on('will-navigate', (e) => e.preventDefault())
    if (!testing) window.once('ready-to-show', () => window.show())
    window.loadURL('storm://game/index.html')
  })
  app.on('window-all-closed', () => app.quit())
}
