// La voz, la cabina, el sonido y el video son adorno: si alguno falla, se anota
// una vez en la consola y la carrera sigue.
const reported = new Set();

function report(label, error) {
  if (reported.has(label)) return;
  reported.add(label);
  console.warn(`Falló ${label}; la carrera sigue sin eso.`, error);
}

/** Envuelve cada método del objeto para que nunca lance hacia quien lo llama. */
export function harmless(label, target) {
  // los métodos propios y, si es de una clase, los de la clase (los getters quedan como están)
  const proto = Object.getPrototypeOf(target);
  const owners = proto === Object.prototype ? [target] : [proto, target];
  const methods = owners.flatMap((owner) => Object.entries(Object.getOwnPropertyDescriptors(owner)));
  for (const [name, { value: method }] of methods) {
    if (name === "constructor" || typeof method !== "function") continue;
    target[name] = function (...args) {
      try {
        return method.apply(this, args);
      } catch (error) {
        report(`${label}.${name}`, error);
        return null;
      }
    };
  }
  return target;
}
