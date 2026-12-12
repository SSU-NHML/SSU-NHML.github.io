---
title: Professor
description: Profile of Young-Je Kwark, Professor of Materials Science and Engineering at Soongsil University.
---
{% assign professor = site.data.professor %}

<div class="professor-profile">
  <div class="professor-intro{% if professor.photo %} professor-intro-with-photo{% endif %}">
    <div class="professor-intro-copy">
      <h1>{{ professor.name | escape }}</h1>
      <p class="professor-position">{{ professor.position | escape }}</p>
      <p>{{ professor.department | escape }}<br>{{ professor.university | escape }}</p>
    </div>
    {% if professor.photo %}
      {% include responsive-image.html class="professor-photo" src=professor.photo alt=professor.name priority="high" sizes="(max-width: 464px) calc(100vw - 80px), (min-width: 960px) and (orientation: landscape) 448px, 384px" %}
    {% endif %}
    <div class="professor-education">
      <h2>Education</h2>
      {% include professor-timeline.html entries=professor.education %}
    </div>
  </div>

  <div class="professor-details">
    <div class="professor-sections">
      <div class="professor-section">
        <h2>Career</h2>
        {% include professor-timeline.html entries=professor.career %}
      </div>

      <div class="professor-section">
        <h2>Research Interests</h2>
        {% for area in professor.research_interests %}
          <h3>{{ area.title | escape }}</h3>
          <ul>
            {% for topic in area.topics %}
              <li>{{ topic | escape }}</li>
            {% endfor %}
          </ul>
        {% endfor %}
      </div>
    </div>
  </div>
</div>
