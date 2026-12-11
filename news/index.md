---
title: News & Photos
---
{% assign news_posts = site.posts | sort: 'date' | reverse %}
{% assign examples = news_posts | where: 'example', true %}
<div class="news-page" data-news-index>
  <h1>News &amp; Photos</h1>
  {% if examples.size > 0 %}
    <p class="news-notice">Posts marked “Example” are fictional. Images are illustrative.</p>
  {% endif %}
  <div class="news-filters" role="group" aria-label="Filter by category" hidden>
    <button type="button" data-news-filter="all" aria-pressed="true">All</button>
    {% for category in site.data.news_categories %}
      <button type="button" data-news-filter="{{ category | slugify }}" aria-pressed="false">{{ category | escape }}</button>
    {% endfor %}
  </div>
  <p class="news-empty" role="status"{% if news_posts.size > 0 %} hidden{% endif %}>No posts in this category.</p>

  <div class="news-list">
    {% for post in news_posts %}
      {% assign category = post.news_category | default: post.categories.first | default: 'Announcements' %}
      <article class="news-row" data-news-category="{{ category | slugify }}">
        <a class="news-row-link" href="{{ post.url | relative_url }}" aria-label="{{ post.title | escape }}">
          {% assign thumbnail = post.image | default: '/images/photo.jpg' %}
          {% if forloop.first %}
            {% include responsive-image.html class="news-thumb" src=thumbnail alt="" priority="high" sizes="(max-width: 550px) calc(100vw - 80px), (max-width: 1080px) 29vw, 290px" %}
          {% else %}
            {% include responsive-image.html class="news-thumb" src=thumbnail alt="" loading="lazy" sizes="(max-width: 550px) calc(100vw - 80px), (max-width: 1080px) 29vw, 290px" %}
          {% endif %}
          <div class="news-row-copy">
            <p class="news-kicker">{{ category | escape }}{% if post.example %} <span>Example</span>{% endif %}</p>
            <h2>{{ post.title | escape }}</h2>
            <p class="news-excerpt">{{ post.summary | default: post.excerpt | strip_html | normalize_whitespace | escape }}</p>
            <time datetime="{{ post.date | date_to_xmlschema }}">{{ post.date | date: '%d %b %Y' }}</time>
          </div>
        </a>
      </article>
    {% endfor %}
  </div>

  <nav class="news-pagination" aria-label="News pages" hidden>
    <button type="button" data-news-step="-1">Previous</button>
    <span class="news-page-status" role="status"></span>
    <button type="button" data-news-step="1">Next</button>
  </nav>
</div>
