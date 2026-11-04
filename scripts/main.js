/**
 * Automated Animations - Ignore Token Scale
 *
 * O Automated Animations calcula o tamanho dos efeitos "on token" em
 * AAHandler#getSize usando:
 *   Math.max(width * texture.scaleX, height * texture.scaleY) / ringSubjectScale
 * Ou seja, a escala visual da imagem do token aumenta o efeito.
 *
 * A classe AAHandler não é exportada globalmente, então capturamos a
 * instância no hook "aa.preDataSanitize" (disparado antes de qualquer
 * sequência ser montada) e substituímos getSize no protótipo.
 */

const MODULE_ID = "aa-ignore-token-scale";
const PATCHED = Symbol.for(`${MODULE_ID}.patched`);

Hooks.once("init", () => {
  game.settings.register(MODULE_ID, "enabled", {
    name: "AAITS.enabled.name",
    hint: "AAITS.enabled.hint",
    scope: "world",
    config: true,
    type: Boolean,
    default: true,
  });
});

function patchHandlerPrototype(handler) {
  const proto = handler ? Object.getPrototypeOf(handler) : null;
  if (!proto || proto[PATCHED] || typeof proto.getSize !== "function") return;

  const original = proto.getSize;

  proto.getSize = function (isRadius = false, size = 1, token, addToken = false) {
    if (!game.settings.get(MODULE_ID, "enabled")) {
      return original.call(this, isRadius, size, token, addToken);
    }
    const td = token?.document ?? token;
    // Tamanho real no grid (1, 0.5, 2, ...), sem texture.scale e sem ring scale
    const gridSize = Math.max(Number(td?.width) || 1, Number(td?.height) || 1);

    if (isRadius && addToken) return (size * 2) + gridSize;
    if (isRadius) return size * 2;
    return gridSize * 1.5 * size;
  };

  proto[PATCHED] = true;
  console.log(`${MODULE_ID} | AAHandler.getSize patched (token scale ignored)`);
}

Hooks.on("aa.preDataSanitize", (handler) => patchHandlerPrototype(handler));
