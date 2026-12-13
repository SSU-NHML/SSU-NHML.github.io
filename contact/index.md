---
title: Contact
---
{% assign professor = site.data.professor %}
{% assign location = '숭실대학교 형남공학관' | url_encode %}
{% include section.html size="full" %}

<div class="contact-page">
  <h1>Contact</h1>
  <div class="contact-layout">
    <h2 class="contact-name">{{ professor.name | escape }}</h2>
    <div class="contact-details">
      <p>{{ professor.department | escape }}<br>{{ professor.university | escape }}</p>
      <dl>
        <dt>Email</dt>
        <dd><a href="mailto:{{ professor.email | escape }}">{{ professor.email | escape }}</a></dd>
        <dt>Phone</dt>
        <dd><a href="tel:{{ professor.phone | remove: '-' | escape }}">{{ professor.phone | escape }}</a></dd>
        <dt>Office</dt>
        <dd>{{ professor.office | escape }}</dd>
      </dl>
    </div>

    <figure class="contact-photo">
      {% include responsive-image.html src="/images/contact/hyungnam-engineering-building.webp" alt="Hyungnam Memorial Engineering Building at Soongsil University" loading="lazy" sizes="(max-width: 950px) 92vw, (max-width: 1340px) 37vw, 480px" %}
    </figure>
    <iframe
      class="contact-map"
      title="Map of Hyungnam Memorial Engineering Building, Soongsil University"
      src="https://maps.google.com/maps?q={{ location }}&amp;output=embed"
      loading="lazy"
      referrerpolicy="strict-origin-when-cross-origin"
    ></iframe>
    <a class="contact-map-link" href="https://maps.app.goo.gl/HVTToo2sdtsgcH5Z9">Open in Google Maps <span class="link-arrow" aria-hidden="true"></span></a>
  </div>
</div>
