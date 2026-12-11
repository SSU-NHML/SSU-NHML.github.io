---
title: "Research"
---

{% assign research_banner = "images/research/intro-banner.png" | file_exists %}
{% if research_banner %}
{% include section.html size="full" %}

<div class="research-intro-banner">
  <h1 class="research-page-title">Research</h1>
  <img src="{{ research_banner | relative_url }}" width="1671" height="941" fetchpriority="high" alt="New bonds form, Hard ones break, Molecules find their way, Like we do.">
</div>

{% include section.html %}
{% endif %}

{% include research-topic.html topic=site.data.chemical_recycling %}
