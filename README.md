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

A versão **1.1.0** é destinada ao **Foundry VTT 14** e requer **Automated Animations 8.0.0 ou superior** e **Sequencer 4.2.3 ou superior**, em versões compatíveis com V14. O manifest informa essas exigências ao instalador do Foundry. O link de instalação continua o mesmo.

Se você migrou do V13, atualize também o Automated Animations: a série 6.x não atende aos requisitos desta versão. Reinicie o mundo após atualizar os módulos. Para continuar no Foundry V13, use a [release 1.0.0](https://github.com/vinipdiass/aa-ignore-token-scale/releases/tag/v1.0.0).

## Configuração

Em **Configure Settings → Automated Animations - Ignore Token Scale**, a opção **Ignorar escala do token** vem ativada. Ao desativá-la, o cálculo original do Automated Animations volta a ser usado.

A configuração é do mundo e se aplica a todos os clientes que ativarem o módulo. Efeitos persistentes já criados devem ser encerrados e recriados para usar o novo cálculo.

## Funcionamento

O módulo usa o hook `aa.preDataSanitize` para interceptar `AAHandler.getSize` antes da montagem das animações. O cálculo utiliza `Math.max(width, height)`, preservando tokens fracionários e retangulares, sem ler `texture.scaleX`, `texture.scaleY` ou `ring.subject.scale`.

O fator padrão de tamanho do Automated Animations (`1.5 × size`) e as opções `isRadius` e `addTokenWidth` são preservados. A extensão atua nos efeitos que usam esse método do Automated Animations; ela não altera o tamanho visual do token.

Como a extensão intercepta um método interno, mudanças futuras no Automated Animations podem exigir atualização. A validação automatizada cobre o cálculo e o hook; a aparência das animações precisa ser conferida dentro do Foundry.

## Validação do V14

O hook e a assinatura do método foram conferidos no pacote oficial do **Automated Animations 8.0.7**. As dimensões `width` e `height` continuam representando unidades do grid no [TokenDocument do V14](https://foundryvtt.com/api/v14/classes/foundry.documents.TokenDocument.html). O cálculo existente foi preservado.

Execute os testes com Node.js:

```sh
node --test tests/v14.test.cjs
```

Os testes cobrem tokens de 0,5, 1 e 2 espaços, tokens retangulares, mudanças de escala da imagem e do Dynamic Ring, raios, multiplicadores e retorno ao comportamento original ao desativar a configuração. Para conferir também o contrato com o pacote real do AA, defina `AA_BUNDLE_PATH` com o caminho de `dist/autoanimations.js` da release oficial antes de executar os testes. Essa verificação executa apenas o método de tamanho extraído do pacote; não inicia um mundo Foundry.

## Publicação

O pacote instalável é `dist/module.zip`, com `module.json`, `scripts/main.js` e as traduções na raiz do ZIP. A release `v1.1.0` distribui os anexos `module.json` e `module.zip`. O manifest aponta para o ZIP desta versão; o endereço `releases/latest/download/module.json` entrega a versão mais recente.

---

**English:** Version 1.1.0 targets Foundry VTT 14 and requires Automated Animations 8.0.0+ and Sequencer 4.2.3+ with V14 support. It sizes OnToken, Active Effect and Aura animations using the token's grid footprint instead of its texture or Dynamic Ring scale. Fractional token sizes, animation size multipliers and radius options are preserved. Use the same manifest URL above to install or update it.
