---
title: "Research"
---

{% include section.html size="full" %}

<div class="research-page">
  <h1 class="research-page-title">Research</h1>

  <div class="research-intro-banner research-intro-banner-with-text">
    {% include responsive-image.html src="/images/research/intro-banner-4x1.webp" priority="high" sizes="100vw" alt="" %}
    <p class="research-intro-quote">New bonds form,<br>
      Hard ones break,<br>
      Molecules find their way,<br>
      Like we do.</p>
  </div>

  <div class="research-content">
    {% assign topics = site.data.research_topics | hash_values | sort: 'order' %}
    {% for topic in topics %}
      {% if topic.subtitle or topic.image or topic.paragraphs.size > 0 %}
        {% include research-topic.html topic=topic %}
      {% endif %}
    {% endfor %}
  </div>
</div>
