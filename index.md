---
---
<section class="home-hero" aria-labelledby="home-title">
  <div class="site-container hero-grid{% unless site.data.lab.hero_image %} hero-grid-with-particles{% endunless %}">
    {% unless site.data.lab.hero_image %}
    <script>
      (() => {
        const hero = document.currentScript.parentElement;
        // Only the desktop window geometry is used for the legacy zoom adjustment.
        const desktopWindow = matchMedia("(hover: hover) and (pointer: fine)");

        function updateLayout() {
          if (desktopWindow.matches) {
            const estimatedZoom = window.outerWidth / window.innerWidth;
            hero.style.setProperty("--hero-zoom-shift", `${Math.max(0, estimatedZoom - 1) * 180}px`);
            hero.classList.toggle("is-side-by-side",
              window.innerWidth >= 640 && estimatedZoom < 1.625);
            return;
          }

          const style = getComputedStyle(hero);
          const availableWidth = hero.clientWidth;
          const rootFontSize = parseFloat(getComputedStyle(document.documentElement).fontSize);
          const columnMinimums = parseFloat(style.getPropertyValue("--hero-copy-min")) +
            parseFloat(style.getPropertyValue("--hero-figure-min"));
          const minimumWidth = parseFloat(style.columnGap) + columnMinimums * rootFontSize;
          hero.style.removeProperty("--hero-zoom-shift");
          hero.classList.toggle("is-side-by-side", availableWidth >= minimumWidth);
        }

        function updateWindowMode() {
          hero.classList.toggle("uses-window-zoom", desktopWindow.matches);
          updateLayout();
        }

        updateWindowMode();
        window.addEventListener("resize", updateLayout);
        desktopWindow.addEventListener("change", updateWindowMode);
      })();
    </script>
    {% endunless %}
    <div class="hero-copy">
      <h1 id="home-title">{{ site.data.lab.title_first_line | escape }}<br> {{ site.data.lab.title_second_line | escape }}</h1>
      <p class="hero-department">{{ site.data.lab.hero_subtitle | escape }}</p>
      <div class="hero-actions">
        <a class="hero-button" href="{{ '/research/' | relative_url }}">{{ site.data.lab.research_button | escape }} <span class="link-arrow" aria-hidden="true"></span></a>
        <a class="text-link" href="{{ '/lab-members/' | relative_url }}">{{ site.data.lab.members_button | escape }} <span class="link-arrow" aria-hidden="true"></span></a>
      </div>
    </div>
    <figure class="hero-figure">
      {% if site.data.lab.hero_image %}
        {% include responsive-image.html class="hero-image" src=site.data.lab.hero_image alt=site.data.lab.hero_alt priority="high" sizes="(max-width: 700px) 92vw, (max-width: 1350px) 45vw, 570px" %}
      {% else %}
        <div class="hero-artwork" data-particle-logo data-logo-src="{{ site.logo | relative_url }}" role="img" aria-label="NHML molecular logo">
          <canvas aria-hidden="true"></canvas>
        </div>
        <script src="{{ '/assets/js/particle-logo.js?v=7' | relative_url }}" defer
          onerror="this.previousElementSibling.classList.add('is-static')"
          onload="if (!this.previousElementSibling.hasAttribute('data-particle-ready')) this.onerror()"></script>
      {% endif %}
    </figure>
  </div>
</section>

<section class="home-overview" aria-label="Laboratory overview">
  <div class="site-container overview-grid">
    <div>
      <h2>About the lab</h2>
      <p>{{ site.data.lab.introduction | default: "The laboratory introduction is forthcoming." | escape }}</p>
    </div>
    <div>
      <h2>Research areas</h2>
      {% assign home_topics = site.data.research_topics | hash_values | where: 'show_on_home', true | sort: 'home_order', 'last' %}
      {% if home_topics.size > 0 %}
        <div class="home-research-cards" data-research-picker>
          <div class="home-research-icons">
            {% for topic in home_topics limit: 4 %}
              {% capture icon %}
                {% if topic.home_icon %}
                  {% include responsive-image.html src=topic.home_icon alt="" width=320 height=320 loading="lazy" %}
                {% endif %}
              {% endcapture %}
              {% capture attributes %}data-research-option aria-label="{{ topic.title | escape }}"{% if forloop.first %} class="is-active"{% endif %}{% endcapture %}
              {% if topic.subtitle or topic.image or topic.paragraphs.size > 0 %}
                <a {{ attributes }} href="{{ '/research/' | relative_url }}#{{ topic.id | escape }}">{{ icon }}</a>
              {% else %}
                <button {{ attributes }} type="button">{{ icon }}</button>
              {% endif %}
            {% endfor %}
          </div>
          <div class="home-research-title" aria-hidden="true">
            {% for topic in home_topics limit: 4 %}
              <span data-research-title{% if forloop.first %} class="is-active"{% endif %}>{{ topic.title | escape }}</span>
            {% endfor %}
          </div>
        </div>
        <script src="{{ '/assets/js/home-research.js' | relative_url }}" defer></script>
      {% endif %}
      <a class="text-link" href="{{ '/research/' | relative_url }}">Research overview <span class="link-arrow" aria-hidden="true"></span></a>
    </div>
  </div>
</section>

<section class="home-updates" aria-label="Publications and news">
  <div class="site-container overview-grid">
    {% assign publications = site.data.publications | nhml_publications: site.data.citations %}
    {% assign selected = publications | where: 'selected', true %}
    <div>
      {% if selected.size > 0 or publications.size == 0 %}
        <h2>Selected publications</h2>
      {% else %}
        <h2>Recent publications</h2>
      {% endif %}
      {% assign featured_publications = selected %}
      {% if selected.size == 0 %}
        {% assign featured_publications = publications %}
      {% endif %}
      {% if featured_publications.size > 0 %}
        <ul class="home-list">
          {% for publication in featured_publications limit: 3 %}
            <li>{{ publication.title | escape }}</li>
          {% endfor %}
        </ul>
      {% else %}
        <p>The laboratory’s publication list is forthcoming.</p>
      {% endif %}
      <a class="text-link" href="{{ '/publications/' | relative_url }}">View publications <span class="link-arrow" aria-hidden="true"></span></a>
    </div>
    <div>
      <h2>Recent news</h2>
      {% assign recent_news = site.posts | where_exp: 'post', 'post.example != true' | where_exp: 'post', 'post.published != false' %}
      {% if recent_news.size > 0 %}
        <ul class="home-news-list">
          {% for post in recent_news limit: 4 %}
            {% assign category = post.news_category | default: post.categories.first | default: 'Announcements' %}
            <li>
              <a href="{{ post.url | relative_url }}">
                <span class="home-news-title">{{ post.title | escape }}</span>
                <span class="home-news-meta">
                  <span>{{ category | escape }}</span>
                  <time datetime="{{ post.date | date_to_xmlschema }}">{{ post.date | date: '%d %b %Y' }}</time>
                </span>
              </a>
            </li>
          {% endfor %}
        </ul>
      {% else %}
        <p>Lab news and event photos are forthcoming.</p>
      {% endif %}
      <a class="text-link" href="{{ '/news/' | relative_url }}">News &amp; photos <span class="link-arrow" aria-hidden="true"></span></a>
    </div>
  </div>
</section>

{% include home-photo-album.html %}
