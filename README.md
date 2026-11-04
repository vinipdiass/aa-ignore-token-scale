# Automated Animations — Ignore Token Scale

Módulo para Foundry VTT que faz o Automated Animations dimensionar efeitos **OnToken, Active Effects e Auras** pelo tamanho do token no grid (`width`/`height`), ignorando a escala visual da imagem e a escala do Dynamic Ring.

Um token de 1 × 1 mantém a mesma base de tamanho para seus efeitos ao mudar a escala da imagem de 1 para 2 ou 3. Um token de 0,5 × 0,5 usa uma base menor; um token de 2 × 2 continua usando uma base maior.

Os multiplicadores e as opções de raio configurados no Automated Animations continuam valendo. A extensão remove a influência da escala visual; o desenho de cada animação ainda pode conter margens ou ultrapassar o grid.

## Instalação

No Foundry, abra **Add-on Modules → Install Module**, cole o endereço abaixo em **Manifest URL** e clique em **Install**:

```text
https://github.com/vinipdiass/aa-ignore-token-scale/releases/latest/download/module.json
```

Ative o módulo no mundo junto com suas dependências:

- [Automated Animations](https://github.com/theripper93/autoanimations)
- [Sequencer](https://github.com/fantasycalendar/FoundryVTT-Sequencer)

O manifest declara Foundry VTT 13 como versão mínima. Use versões das dependências compatíveis com sua versão do Foundry.

## Configuração

Em **Configure Settings → Automated Animations - Ignore Token Scale**, a opção **Ignorar escala do token** vem ativada. Ao desativá-la, o cálculo original do Automated Animations volta a ser usado.

A configuração é do mundo e se aplica a todos os clientes que ativarem o módulo. Efeitos persistentes já criados devem ser encerrados e recriados para usar o novo cálculo.

## Funcionamento

O módulo usa o hook `aa.preDataSanitize` para interceptar `AAHandler.getSize` antes da montagem das animações. O cálculo utiliza `Math.max(width, height)`, preservando tokens fracionários e retangulares, sem ler `texture.scaleX`, `texture.scaleY` ou `ring.subject.scale`.

O fator padrão de tamanho do Automated Animations (`1.5 × size`) e as opções `isRadius` e `addTokenWidth` são preservados. A extensão atua nos efeitos que usam esse método do Automated Animations; ela não altera o tamanho visual do token.

Como a extensão intercepta um método interno, mudanças futuras no Automated Animations podem exigir atualização. A validação automatizada cobre o cálculo e o hook; a aparência das animações precisa ser conferida dentro do Foundry.

## Publicação

O pacote instalável é `dist/module.zip`, com `module.json`, `scripts/main.js` e as traduções na raiz do ZIP. Publique uma release `v1.0.0` com os arquivos `dist/module.json` e `dist/module.zip` anexados para disponibilizar o link de instalação acima.

---

**English:** Sizes Automated Animations OnToken, Active Effect and Aura animations using the token's grid footprint instead of its texture or Dynamic Ring scale. Fractional token sizes, animation size multipliers and radius options are preserved. Enable the module alongside Automated Animations and Sequencer, then use the manifest URL above to install or update it.
