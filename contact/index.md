---
title: Contact
---
{% assign professor = site.data.professor %}
{% assign contact = site.data.contact %}
{% assign location = contact.map_query | url_encode %}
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
      {% include responsive-image.html src=contact.photo alt=contact.photo_alt loading="lazy" sizes="(max-width: 950px) 92vw, (max-width: 1340px) 37vw, 480px" %}
    </figure>
    <iframe
      class="contact-map"
      title="Map of Hyungnam Memorial Engineering Building, Soongsil University"
      src="https://maps.google.com/maps?q={{ location }}&amp;output=embed"
      loading="lazy"
      referrerpolicy="strict-origin-when-cross-origin"
    ></iframe>
    <a class="contact-map-link" href="{{ contact.map_url | escape }}">Open in Google Maps <span class="link-arrow" aria-hidden="true"></span></a>
  </div>
</div>
