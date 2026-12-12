---
title: "Research"
---

{% assign research_banner = "images/research/intro-banner-wide.webp" | file_exists %}
{% if research_banner %}
{% include section.html size="full" %}

<div class="research-intro-banner">
  <h1 class="research-page-title">Research</h1>
  {% include responsive-image.html src=research_banner width=1916 height=821 priority="high" sizes="100vw" alt="New bonds form, Hard ones break, Molecules find their way, Like we do." %}
</div>

{% include section.html %}
{% endif %}

{% include research-topic.html topic=site.data.chemical_recycling %}

{% include research-topic.html topic=site.data.fluoropolymer %}
