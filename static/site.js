export const raiz = document.body.dataset.raiz;
export const dia = document.body.dataset.dia;
export const parametros = () => new URLSearchParams(location.search);

export function normalizar(valor) {
  return valor.normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("pt-BR");
}

export async function json(url) {
  const resposta = await fetch(url);
  if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
  return resposta.json();
}

export function iniciarFiltros(form, atualizar) {
  const campos = [...form.querySelectorAll("input[name], select[name]")];
  for (const campo of campos) {
    const valor = parametros().get(campo.name);
    if (campo.type === "checkbox") campo.checked = valor === campo.value;
    else if (valor !== null) campo.value = valor;
  }
  form.hidden = false;
  function alterar() {
    const busca = new URLSearchParams();
    for (const [chave, valor] of new FormData(form)) if (valor.trim()) busca.set(chave, valor.trim());
    history.replaceState(null, "", location.pathname + (busca.size ? `?${busca}` : ""));
    atualizar(busca);
  }
  let espera;
  form.addEventListener("input", (evento) => {
    clearTimeout(espera);
    if (evento.target.type === "search") espera = setTimeout(alterar, 110);
    else alterar();
  });
  form.addEventListener("submit", (evento) => {
    evento.preventDefault();
    clearTimeout(espera);
    alterar();
  });
  form.addEventListener("reset", () => {
    clearTimeout(espera);
    setTimeout(alterar, 0);
  });
}

export function restaurarPosicao(busca) {
  const pos = busca.get("pos");
  const alvo = pos && document.getElementById(`item-${pos}`);
  if (alvo) {
    alvo.querySelector("a")?.focus({ preventScroll: true });
    alvo.scrollIntoView({ block: "center" });
  }
}

function rotaData(form) {
  form.hidden = false;
  form.addEventListener("submit", async (evento) => {
    evento.preventDefault();
    const data = form.elements.dia.value;
    const destino = form.dataset.destino;
    const url = `${raiz}${data}/${destino}`;
    const status = form.querySelector("[role=status]");
    try {
      if ((await fetch(url, { method: "HEAD" })).ok) {
        location.assign(url);
        return;
      }
      status.textContent = "Edição indisponível. Confira o arquivo de edições.";
      status.classList.remove("sr");
    } catch {
      status.textContent = "Falha ao consultar a data. Tente novamente.";
      status.classList.remove("sr");
    }
  });
}

function clipping(container) {
  const form = container.querySelector("form");
  const filtroExtra = form.querySelector("[data-filtro-extra]");
  const linhas = [...container.querySelectorAll("[data-noticia]")];
  const secoes = [...container.querySelectorAll("[data-secao]")];
  const status = container.querySelector("[data-status]");
  let indice, revisao = 0;
  async function atualizar(busca) {
    const rodada = ++revisao;
    const titulo = normalizar(busca.get("q") || "");
    const fonte = busca.get("fonte");
    const secao = busca.get("secao");
    const extra = filtroExtra && busca.get(filtroExtra.name);
    const filtrando = titulo || fonte || secao || extra;
    if (!filtrando) {
      for (const item of [...secoes, ...linhas]) item.hidden = false;
      status.textContent = "";
      restaurarPosicao(busca);
      return;
    }
    try {
      indice ??= json(container.dataset.index).catch((erro) => { indice = null; throw erro; });
      const noticias = await indice;
      if (rodada !== revisao) return;
      let total = 0;
      noticias.forEach(([t, f, s, , , rotuloFonte, valorExtra], i) => {
        const visivel = (!titulo || normalizar(t).includes(titulo))
          && (!fonte || fonte === f || fonte === rotuloFonte) && (!secao || secao === s)
          && (!extra || extra === valorExtra);
        linhas[i].hidden = !visivel;
        if (visivel) total++;
      });
      for (const item of secoes) item.hidden = !item.querySelector("[data-noticia]:not([hidden])");
      status.textContent = total === 1 ? "1 notícia encontrada." : `${total} notícias encontradas.`;
      restaurarPosicao(busca);
    } catch {
      if (rodada === revisao) status.textContent = "Falha ao carregar a busca. Tente novamente.";
    }
  }
  iniciarFiltros(form, atualizar);
  const busca = parametros();
  document.querySelector(".busca-cabecalho input").value = busca.get("q") || "";
  atualizar(busca);
}

function encaixarCards(grade) {
  const cards = [...grade.querySelectorAll(".chamada")];
  const [manchete, ...chamadas] = cards;
  const invertida = grade.classList.contains("invertida");

  function organizar() {
    const estilos = getComputedStyle(grade);
    const colunas = Number(estilos.getPropertyValue("--colunas-cards"));
    grade.toggleAttribute("data-encaixe", colunas > 1);
    if (colunas <= 1) return;

    const intervalo = parseFloat(estilos.columnGap);
    const [alturaManchete, ...alturas] = cards.map((card) => card.getBoundingClientRect().height);
    const colunaManchete = invertida ? colunas - 2 : 0;
    const topos = Array(colunas).fill(0);
    topos.fill(alturaManchete + intervalo, colunaManchete, colunaManchete + 2);
    manchete.style.setProperty("--coluna-card", colunaManchete);

    chamadas.forEach((card, indice) => {
      const topo = Math.min(...topos);
      const coluna = topos.indexOf(topo);
      card.style.setProperty("--coluna-card", coluna);
      card.style.setProperty("--topo-card", `${topo}px`);
      topos[coluna] += alturas[indice] + intervalo;
    });
    grade.style.setProperty("--altura-grade", `${Math.max(...topos) - intervalo}px`);
  }

  let quadro;
  const observador = new ResizeObserver(() => {
    if (quadro) return;
    quadro = requestAnimationFrame(() => {
      quadro = null;
      organizar();
    });
  });
  organizar();
  for (const card of cards) observador.observe(card);
}

const seletor = document.querySelector("[data-data]");
if (seletor) rotaData(seletor);
const lista = document.querySelector("[data-clipping]");
if (lista) clipping(lista);

for (const imagem of document.querySelectorAll(".foto-chamada img")) {
  const ocultar = () => { imagem.closest("figure").hidden = true; };
  if (imagem.complete && imagem.naturalWidth === 0) ocultar();
  else imagem.addEventListener("error", ocultar, { once: true });
}

if ("ResizeObserver" in window) {
  document.querySelectorAll(".grade-secao:not(.compacta, .unica)").forEach(encaixarCards);
}
