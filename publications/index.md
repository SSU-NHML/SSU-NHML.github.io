---
title: Publications
---
{% assign publications = site.data.citations | where: 'nhml_publication', true | where_exp: 'publication', "publication.date >= '2005'" | sort: 'date' | reverse %}

<div class="publications-page">
  <h1>Publications</h1>

  {% if publications.size > 0 %}
    {% assign previous_year = '' %}
    {% for publication in publications %}
      {% assign year = publication.date | slice: 0, 4 %}
      {% unless year == previous_year %}
        <h2>{{ year | escape }}</h2>
        {% assign previous_year = year %}
      {% endunless %}
      {% include publication.html publication=publication %}
    {% endfor %}
  {% elsif site.data.publications.size > 0 %}
    {% include list.html data="publications" component="citation" highlight_lab_authors=true %}
  {% else %}
    <p>The publication list is being compiled.</p>
  {% endif %}
</div>
