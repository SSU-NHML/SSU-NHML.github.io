{
  const news = document.querySelector("[data-news-index]");

  if (news) {
    const filters = news.querySelector(".news-filters");
    const buttons = [...filters.querySelectorAll("[data-news-filter]")];
    const rows = [...news.querySelectorAll("[data-news-category]")];
    const pager = news.querySelector(".news-pagination");
    const previous = pager.querySelector('[data-news-step="-1"]');
    const next = pager.querySelector('[data-news-step="1"]');
    const status = pager.querySelector(".news-page-status");
    const empty = news.querySelector(".news-empty");
    const pageSize = 5;
    let category;
    let page;

    function render() {
      const matching = rows.filter(row => category === "all" || row.dataset.newsCategory === category);
      const pages = Math.max(1, Math.ceil(matching.length / pageSize));
      page = Math.max(1, Math.min(page, pages));
      const visible = new Set(matching.slice((page - 1) * pageSize, page * pageSize));

      rows.forEach(row => { row.hidden = !visible.has(row); });
      buttons.forEach(button => {
        button.setAttribute("aria-pressed", String(button.dataset.newsFilter === category));
      });
      empty.hidden = matching.length > 0;
      pager.hidden = pages <= 1;
      previous.disabled = page === 1;
      next.disabled = page === pages;
      status.textContent = `Page ${page} of ${pages}`;
    }

    function readUrl() {
      const query = new URLSearchParams(location.search);
      const requestedCategory = query.get("category");
      category = buttons.some(button => button.dataset.newsFilter === requestedCategory) ? requestedCategory : "all";
      page = Number.parseInt(query.get("page"), 10) || 1;
      render();
    }

    function updateUrl() {
      render();
      const url = new URL(location.href);
      if (category === "all") url.searchParams.delete("category");
      else url.searchParams.set("category", category);
      if (page === 1) url.searchParams.delete("page");
      else url.searchParams.set("page", page);
      if (url.href !== location.href) history.pushState(null, "", url);
    }

    filters.addEventListener("click", event => {
      const button = event.target.closest("[data-news-filter]");
      if (!button) return;
      category = button.dataset.newsFilter;
      page = 1;
      updateUrl();
    });

    pager.addEventListener("click", event => {
      const button = event.target.closest("[data-news-step]");
      if (!button) return;
      page += Number(button.dataset.newsStep);
      updateUrl();
      filters.querySelector('[aria-pressed="true"]').focus();
    });

    window.addEventListener("popstate", readUrl);
    filters.hidden = rows.length === 0;
    readUrl();
  }

  const lightbox = document.querySelector(".news-lightbox");
  if (lightbox && typeof lightbox.showModal === "function") {
    const fullImage = lightbox.querySelector("img");
    let opener;
    document.querySelectorAll("[data-news-photo]").forEach(link => {
      link.addEventListener("click", event => {
        if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
        event.preventDefault();
        opener = link;
        fullImage.src = link.href;
        fullImage.alt = link.querySelector("img").alt;
        lightbox.showModal();
      });
    });
    lightbox.addEventListener("click", event => {
      if (event.target === lightbox) lightbox.close();
    });
    lightbox.addEventListener("close", () => {
      fullImage.removeAttribute("src");
      opener?.focus();
    });
  }
}
