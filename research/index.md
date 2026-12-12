---
title: "Research"
---

{% assign research_banner = "images/research/intro-banner-wide.webp" | file_exists %}
{% include section.html size="full" %}

<div class="research-page">
  <h1 class="research-page-title">Research</h1>

  {% if research_banner %}
  <div class="research-intro-banner">
    {% include responsive-image.html src=research_banner width=1916 height=821 priority="high" sizes="100vw" alt="New bonds form, Hard ones break, Molecules find their way, Like we do." %}
  </div>
  {% endif %}

  <div class="research-content">
    {% include research-topic.html topic=site.data.chemical_recycling %}
    {% include research-topic.html topic=site.data.fluoropolymer %}
  </div>
</div>
