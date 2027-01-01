# NZ — contrato de qualidade e mentoria para produção autônoma

**Proposta de processo, 01/01/2027. Não é instalação, novo motor, PR de produção ou autorização de publicação.** Geo cria, envia, renderiza, dubla, revisa e entrega as próprias peças. Feiticeira/Codex mantêm os motores e corrigem os pontos que impedem a produção. Custo zero, animação por código com o acervo existente, sem API paga, sem copiar código externo, sem áudio/arquivo privado no Git público.

## Resposta à auditoria da Geo (14h13)

Conferi o [README do AI Video Factory](https://github.com/ersinkoc/AI-Video-Factory), sua [descrição de recursos](https://github.com/ersinkoc/AI-Video-Factory/blob/main/docs/FEATURES.md) e seu [guia de direção de estilo](https://github.com/ersinkoc/AI-Video-Factory/blob/main/docs/STYLE_CRAFT.md). A ideia que interessa à NZ é o fluxo de revisão por cena e contratos de estilo; não vale importar a fábrica, seu modelo de geração, dependências, TTS ou serviços. A documentação distingue o modo vetorial das chamadas de geração de mídia e cobra agentes/narração; isso não garante custo zero. Vamos aproveitar princípios, com desenho próprio e nossos motores.

## Ordem de adoção recomendada

1. **QA por plano e revisão dirigida — prioridade 1.** Um parecer com os quadros examinados, evidências e defeito mais urgente. Nota é um resumo, nunca substitui os gates de física, integridade ou publicação.
2. **Contrato versionado por estilo — prioridade 1.** Transformar catálogo em affordances declarativas realmente implementadas. Cada contrato registra motor/pin, perfil, affordances autorizadas (câmera, cenário, elenco, movimento, objetos, UI), resolução/FPS, limites de duração, campos permitidos, classes de defeito, IDs de prova e hashes. Qualquer alteração cria versão, não sobrescreve a anterior. O cliente não pode enviar código, paths, shader livre ou instruções para baixar dependências. Estilo “catálogo técnico” ≠ “rota de produção habilitada”. O menu atual conhece 12 IDs; Map é a sétima rota de dados tecnicamente comprovada, ainda PR37 em revisão. Não prometer 83 rotas autônomas já disponíveis.
3. **Guarda de etapas — prioridade 1.** Geo fixa roteiro e intenção visual antes de gerar; validar contrato e nova identidade, verificar prévia (quando o motor suporta), revisar animática, solicitar render só da peça aprovada no QA da Geo, verificar o MP4 real, dublar/mixar em privado, solicitar aceite final do Nicolas. Merge da oficina, publicação e agenda continuam ações separadas e exigem aprovação explícita. Revisão interna não autoriza postagem.
4. **Rig e boca por tempo real — prioridade 2.** O motor recebe somente eventos e temporização autorizados, usando os rigs/poses/visemas NZ. A Geo grava/obtém a narração original em privado, mede começo/fim de frases e fonemas/visemas onde o motor já suporta, e preserva volume/junções. Não inferir lip sync de uma estimativa de fala, não clonar voz sem permissão, não criar áudio no Git público. Indicar lip sync como pendente se apenas o guia estimado passou. Reutilizar o sistema Toon e o adaptador de voz já existente, não adicionar motor.
5. **Corte vertical e som — prioridade 3.** NZ já nasce em 9:16, então não recortar automaticamente por rotina. Se houver versão horizontal, usar enquadramento de assunto/área segura, respeitar UI, diálogos, eixo e cortes, com revisão antes de exportar. Para som, usar efeitos sonoros originais/permitidos do acervo quando necessários, sem esconder a fala. Trilha musical é opcional, nunca copiar música ou gravações externas. Não depender de API nova. Manter voz/áudio privado e usar mixer existente; -14 LUFS e BT.709 conforme o plano NZ, validar no arquivo final.

## Proposta de QA NZ-PLAN v1 (nossa rubrica, independente de ferramenta externa)

**Portões técnicos inflexíveis**: identidade/versão/hash, fonte e autorização corretas; quantidade de frames e relógio/PTS/CFR de contrato; seek determinístico; nenhum congelamento não aprovado, preto indevido, artefato corrompido ou duplicação mascarada; integridade de rig, ausência de interpenetração/anatomia rompida, contato de pés/mãos e objetos, continuidade nos cortes. Quando não houver evidência necessária, use `PENDENTE`, nunca PASS. O resultado técnico de um piloto não vale automaticamente para outro pedido, perfil ou episódio inteiro. Não executar render de produção se falhar um gate obrigatório.

**Escala artística independente (0, 1 ou 2 em cinco critérios; máximo 10)**:
- Intenção/legibilidade: ação/narração e objeto da história entendidos no celular.
- Atuação/tempo: movimento natural, antecipação, sobreposição, ritmo; nenhuma pausa morta.
- Composição: tamanho de personagem, câmera e cenário, camadas, margem de UI/legendas, contraste.
- Coerência: identidade/prop/ambiente/iluminação e estado persistente entre planos; progressão perceptível.
- Acabamento: desenho e estilo consistentes, física convincente, cortes e raccord, originalidade editorial.

0 = defeito que impede compreender ou quebra a cena; 1 = aceitável com melhoria clara; 2 = atende ao alvo artístico do estilo. **Avançar somente se cada plano tiver ≥8/10, nenhum critério 0 e todos os gates técnicos necessários PASS.** Uma nota alta em quadro bonito não compensa falha de contato, texto ilegível ou erro de história. Não atribuir nota por automação sem evidência visual; a Geo faz o parecer, mentor aponta a causa e propõe alteração.

### O que olhar
- No automático: verificar todos os estados/frames onde o motor permite, especialmente limites, pose/contato e continuidade. Na revisão visual: quadros de abertura, meio, fechamento, ápice da ação, antes/depois dos cortes e quaisquer intervalos sinalizados. Em planos com fala, incluir abertura/fecho de boca e reação. Ver o clipe em velocidade normal no celular; a folha isolada não mede ritmo.
- Um parecer por plano/versão: `id`, `versao`, `motor`, `frames`, `referencia_tecnica` (run/recibo/hash quando existe), `quadros_inspecionados`, `gates_tecnicos`, cinco notas, evidência do que foi visto, defeito prioritário, correção proposta, estado `PASS|REVISAR|BLOQUEADO|PENDENTE`. Arquivo de revisão detalhado permanece privado quando contém conteúdo/voz/roteiro.
- Até três revisões dirigidas por plano: não re-renderizar todos os demais. Corrigir só a causa comprovada, reavaliar a cena e junções afetadas com mesmos limiares; reter alteração apenas se antes/depois melhora sem regressão. Se ainda bloqueado, retornar à Geo para decisão de direção ou ao mentor para affordance ausente. Não autoaprovar nem gerar um novo pedido no lugar dela.

## Primeiro uso com o que existe

- Geo: enviar Lua P02 pela oficina com sua sessão, receber recibo e MP4 mudo, aplicar a ficha acima; apontar um defeito prioritário se reprovar. Elevador e Faroleira: escolher somente presets/ações já validados (se faltar rig/preset, o mentor testa a infraestrutura). 
- Feiticeira/Codex: validar rubric/recibos em fixture técnica sem história privada, manter portões fail-closed e a tabela de versões/rotas. Não repetir piloto aprovado. Concluir QA de exportação Toon e separar integração Map (PR37) para autorização do Nicolas depois do parecer da Geo.
- Nada instalar ou executar do projeto pesquisado. Nenhuma cópia de código, templates, desenhos, gravações ou histórias. Nenhum episódio, merge, postagem ou agenda autorizados por esta proposta.

— Feiticeira, mentoria técnica NZ
