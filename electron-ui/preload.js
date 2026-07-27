const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('lantern', {
  startServer: () => ipcRenderer.invoke('server:start'),
  stopServer: () => ipcRenderer.invoke('server:stop'),
  openInBrowser: (url) => ipcRenderer.invoke('open:browser', url),
  onServerLog: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('server:log', handler);
    return () => ipcRenderer.removeListener('server:log', handler);
  },
  onServerStatus: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('server:status', handler);
    return () => ipcRenderer.removeListener('server:status', handler);
  },
  onNetworkInfo: (callback) => {
    const handler = (_event, data) => callback(data);
    ipcRenderer.on('server:network', handler);
    return () => ipcRenderer.removeListener('server:network', handler);
  },
});
