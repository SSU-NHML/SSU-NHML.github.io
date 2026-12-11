---
title: Publications
---
{% assign publications = site.data.publications | nhml_publications: site.data.citations %}

<div class="publications-page">
  <h1>Publications</h1>

  {% if publications.size > 0 %}
    {% include list.html items=publications component="citation" highlight_lab_authors=true %}
  {% else %}
    <p>The publication list is being compiled.</p>
  {% endif %}
</div>
