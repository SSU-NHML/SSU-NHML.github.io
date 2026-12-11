---
title: Lab Members
---

<div class="lab-members-page">
  <h1>Lab Members</h1>
  {% assign members = site.members | where_exp: 'member', 'member.published != false' | sort: 'order' %}
  {% assign first_portrait = true %}
  {% for group in site.data.member_groups %}
    {% if group.id == 'alum' %}
      {% assign group_members = members | where: 'group', 'alum' %}
    {% else %}
      {% assign group_members = members | where: 'role', group.id | where_exp: 'member', "member.group != 'alum'" %}
    {% endif %}
    {% if group_members.size > 0 %}
      <div class="lab-member-group">
        <h2>{{ group.title | escape }}</h2>
        <ul class="lab-member-grid">
          {% for member in group_members %}
            <li class="lab-member-card">
              {% if member.image %}
                {% if first_portrait %}
                  {% assign portrait_loading = 'eager' %}
                  {% assign first_portrait = false %}
                {% else %}
                  {% assign portrait_loading = 'lazy' %}
                {% endif %}
                {% include responsive-image.html src=member.image alt=member.name loading=portrait_loading sizes="(max-width: 426px) 64px, (max-width: 706px) 15vw, 106px" %}
              {% endif %}
              <div class="lab-member-info">
                <h3>{{ member.name | escape }}</h3>
                {% if member.links.email %}
                  <a class="lab-member-email" href="mailto:{{ member.links.email | escape }}">
                    <svg aria-hidden="true" width="14" height="12" viewBox="0 0 14 12" fill="none" stroke="currentColor">
                      <rect x="1" y="1.5" width="12" height="9"></rect>
                      <path d="M1 2l6 4.5L13 2"></path>
                    </svg>
                    {{ member.links.email | escape }}
                  </a>
                {% endif %}
                {% if member.description or member.research %}
                  <div class="lab-member-details">
                    {% if member.description %}<p>{{ member.description | escape }}</p>{% endif %}
                    {% if member.research %}<p>Research area: {{ member.research | escape }}</p>{% endif %}
                  </div>
                {% endif %}
              </div>
            </li>
          {% endfor %}
        </ul>
      </div>
    {% endif %}
  {% endfor %}
</div>
