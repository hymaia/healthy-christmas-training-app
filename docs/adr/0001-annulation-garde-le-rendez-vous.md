# ADR-0001 : l'annulation garde le rendez-vous

- **Statut** : accepté
- **Date** : 24/11/2026
- **Décideurs** : Pépin (product manager), Givre (tech lead back), Étoile (DPO, conformité HDS)
- **Ticket** : AB#1012

## Contexte

Quand un lutin annule, l'API supprime la ligne du rendez-vous. L'historique disparaît, et le
créneau n'est pas reproposé aux autres lutins.

Pôle Nord Santé est hébergeur de données de santé. Un rendez-vous annulé fait partie de la
trace à conserver : qui avait réservé, et quand.

## Décision

L'annulation ne supprime plus le rendez-vous : elle le passe au statut `CANCELLED`.

Elle crée aussi un nouveau créneau `AVAILABLE` identique : même médecin, même heure. L'ancien rendez-vous n'est pas recyclé en créneau libre, pour ne pas perdre sa trace.

Raison : traçabilité HDS.

## Conséquences

- Le contrat (`contracts/openapi.yaml`, route `/api/appointments/{id}/cancel`) décrit ce
  comportement depuis le 20/11/2026. L'API ne le suit pas encore : elle supprime la ligne
  (AB#1012).
- Les rendez-vous annulés apparaissent dans l'historique, avec le badge « annulé » du design
  system.

## Questions ouvertes

- Faut-il stocker qui a annulé (lutin, médecin, administrateur) ? Étoile doit préciser ce qu'il
  faut garder. Le changement touche le contrat.

## Sources

- Revue d'architecture du 24/11/2026 (Teams), décision actée par Pépin à 14:08, et récap envoyé
  après le call.
