// Settings for the fake server. The Toolbar changes them, handlers.js reads them.
export const serverConfig = {
  latency: 800, // milliseconds
  fail500: false, // every request returns HTTP 500
  conflict: false, // activity updates return HTTP 409
};

export function setServerOption(name, value) {
  serverConfig[name] = value;
}
