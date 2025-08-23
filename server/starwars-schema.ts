// Pure database schema - no instructions, just data structure
export const STARWARS_DB_SCHEMA = `public.people:
- _id (integer, PRIMARY KEY)
- name (character varying, NOT NULL)
- mass (character varying)
- hair_color (character varying)  
- skin_color (character varying)
- eye_color (character varying)
- birth_year (character varying)
- gender (character varying)
- species_id (bigint) → REFERENCES species(_id)
- homeworld_id (bigint) → REFERENCES planets(_id)
- height (integer)

public.films:
- _id (integer, PRIMARY KEY)
- title (character varying, NOT NULL)
- episode_id (integer, NOT NULL)
- opening_crawl (character varying, NOT NULL)
- director (character varying, NOT NULL)
- producer (character varying, NOT NULL)
- release_date (date, NOT NULL)

public.planets:
- _id (integer, PRIMARY KEY)
- name (character varying)
- rotation_period (integer)
- orbital_period (integer)
- diameter (integer)
- climate (character varying)
- gravity (character varying)
- terrain (character varying)
- surface_water (character varying)
- population (bigint)

public.species:
- _id (integer, PRIMARY KEY)
- name (character varying, NOT NULL)
- classification (character varying)
- average_height (character varying)
- average_lifespan (character varying)
- hair_colors (character varying)
- skin_colors (character varying)
- eye_colors (character varying)
- language (character varying)
- homeworld_id (bigint) → REFERENCES planets(_id)

public.vessels:
- _id (integer, PRIMARY KEY)
- name (character varying, NOT NULL)
- manufacturer (character varying)
- model (character varying)
- vessel_type (character varying, NOT NULL)
- vessel_class (character varying, NOT NULL)
- cost_in_credits (bigint)
- length (character varying)
- max_atmosphering_speed (character varying)
- crew (integer)
- passengers (integer)
- cargo_capacity (character varying)
- consumables (character varying)

public.people_in_films:
- _id (integer, PRIMARY KEY)
- person_id (bigint, NOT NULL) → REFERENCES people(_id)
- film_id (bigint, NOT NULL) → REFERENCES films(_id)

public.planets_in_films:
- _id (integer, PRIMARY KEY)
- planet_id (bigint) → REFERENCES planets(_id)
- film_id (bigint) → REFERENCES films(_id)

public.species_in_films:
- _id (integer, PRIMARY KEY)
- species_id (bigint) → REFERENCES species(_id)
- film_id (bigint) → REFERENCES films(_id)

public.vessels_in_films:
- _id (integer, PRIMARY KEY)
- vessel_id (bigint) → REFERENCES vessels(_id)
- film_id (bigint) → REFERENCES films(_id)

public.pilots:
- _id (integer, PRIMARY KEY)
- person_id (bigint) → REFERENCES people(_id)
- vessel_id (bigint) → REFERENCES vessels(_id)

public.starship_specs:
- _id (integer, PRIMARY KEY)
- vessel_id (bigint) → REFERENCES vessels(_id)
- hyperdrive_rating (numeric)
- MGLT (integer)`;
