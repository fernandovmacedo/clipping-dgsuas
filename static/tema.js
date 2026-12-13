(() => {
  const chave = "clipping-rede-suas:tema";
  const sistema = matchMedia("(prefers-color-scheme: dark)");
  const html = document.documentElement;
  let preferencia;
  let botao;

  try {
    const salvo = localStorage.getItem(chave);
    if (salvo === "claro" || salvo === "escuro") preferencia = salvo;
  } catch {
    // A preferência continua disponível durante a visita se o armazenamento estiver bloqueado.
  }

  function aplicar() {
    const tema = preferencia ?? (sistema.matches ? "escuro" : "claro");
    html.dataset.tema = tema;
    if (!botao) return;
    const escuro = tema === "escuro";
    botao.setAttribute("aria-pressed", String(escuro));
    botao.title = escuro ? "Desativar modo noturno" : "Ativar modo noturno";
    botao.firstElementChild.textContent = escuro ? "☀" : "☾";
  }

  aplicar();
  sistema.addEventListener("change", aplicar);
  document.addEventListener("DOMContentLoaded", () => {
    botao = document.querySelector("[data-tema-botao]");
    aplicar();
    botao.hidden = false;
    botao.addEventListener("click", () => {
      preferencia = html.dataset.tema === "escuro" ? "claro" : "escuro";
      aplicar();
      try {
        localStorage.setItem(chave, preferencia);
      } catch {
        // O tema aplicado permanece até sair da página.
      }
    });
  });
})();
