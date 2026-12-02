"""API d'administration des caractéristiques de ChristlandTech.

Ajout sans remplacement des vues produits existantes.
Route racine attendue : /christland/api/dashboard/specifications/

La suppression d'une caractéristique la désactive : aucune SpecProduit,
SpecVariante ni association existante n'est supprimée par DELETE.
"""
from django.db import transaction
from django.db.models import Q
from django.shortcuts import get_object_or_404
from django.utils.text import slugify
from rest_framework import permissions, serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .auth_jwt import JWTAuthentication
from .models import (
    Attribut, CategorieAttribut, Categories, SpecProduit, SpecVariante,
    ValeurAttribut,
)


class EstAdministrateurCaracteristiques(permissions.BasePermission):
    """Réserver la gestion aux comptes administrateurs actifs du dashboard."""
    message = "Accès réservé à un administrateur actif."

    def has_permission(self, request, view):
        user = getattr(request, "user", None)
        return bool(
            user and user.is_authenticated
            and getattr(user, "actif", False)
            and getattr(user, "role", None) in ("admin", "super_admin")
        )


class BaseSpecificationsView(APIView):
    authentication_classes = [JWTAuthentication]
    permission_classes = [permissions.IsAuthenticated, EstAdministrateurCaracteristiques]


class GroupeAssociationSerializer(serializers.Serializer):
    """Un bloc indépendant : une catégorie racine et ses sous-catégories choisies."""
    categorie_id = serializers.IntegerField(min_value=1)
    sous_categorie_ids = serializers.ListField(
        child=serializers.IntegerField(min_value=1), required=False, allow_empty=True,
    )
    niveau = serializers.ChoiceField(
        choices=[("produit", "Produit"), ("variante", "Variante")], required=False,
    )
    obligatoire = serializers.BooleanField(required=False)
    ordre_liaison = serializers.IntegerField(required=False)

    def validate(self, data):
        root = Categories.objects.filter(
            pk=data["categorie_id"], parent__isnull=True,
            is_deleted=False, est_actif=True,
        ).first()
        if root is None:
            raise serializers.ValidationError({
                "categorie_id": "La catégorie principale active est introuvable."
            })
        children = data.get("sous_categorie_ids", [])
        if len(children) != len(set(children)):
            raise serializers.ValidationError({
                "sous_categorie_ids": "Une sous-catégorie apparaît plusieurs fois."
            })
        valid = set(Categories.objects.filter(
            pk__in=children, parent_id=root.pk,
            is_deleted=False, est_actif=True,
        ).values_list("pk", flat=True))
        if set(children) != valid:
            raise serializers.ValidationError({
                "sous_categorie_ids": "Chaque sous-catégorie doit appartenir à la catégorie parente."
            })
        return data


class EcritureSpecificationSerializer(serializers.Serializer):
    """Champs du futur formulaire Ajouter / Modifier une caractéristique."""
    libelle = serializers.CharField(max_length=120, required=False, trim_whitespace=True)
    code = serializers.SlugField(max_length=80, required=False)
    type = serializers.ChoiceField(choices=Attribut.TYPES, required=False)
    unite = serializers.CharField(max_length=20, required=False, allow_blank=True)
    ordre = serializers.IntegerField(required=False)
    actif = serializers.BooleanField(required=False)

    # Un rattachement explicite à une catégorie racine et, si souhaité,
    # à certaines de ses sous-catégories. Pas de duplication des Attribut.
    categorie_id = serializers.IntegerField(required=False, min_value=1)
    sous_categorie_ids = serializers.ListField(
        child=serializers.IntegerField(min_value=1), required=False,
        allow_empty=True,
    )
    niveau = serializers.ChoiceField(
        choices=("produit", "variante"), required=False,
    )
    obligatoire = serializers.BooleanField(required=False)
    ordre_liaison = serializers.IntegerField(required=False)

    # Version multi-catégories (sans casser les anciens appels categorie_id).
    # Une requête peut contenir plusieurs blocs de catégories.
    associations = GroupeAssociationSerializer(many=True, required=False, allow_empty=False)

    # Ajout d'options sans remplacement destructif des anciennes options.
    valeurs = serializers.ListField(
        child=serializers.CharField(max_length=120, trim_whitespace=True),
        required=False, allow_empty=True,
    )

    def validate(self, data):
        if "associations" in data:
            if "categorie_id" in data or "sous_categorie_ids" in data:
                raise serializers.ValidationError({
                    "associations": "Utilisez associations OU categorie_id, pas les deux."
                })
            root_ids = [b["categorie_id"] for b in data["associations"]]
            if len(root_ids) != len(set(root_ids)):
                raise serializers.ValidationError({
                    "associations": "Une même catégorie principale ne peut figurer qu'une fois."
                })
        if "sous_categorie_ids" in data and "categorie_id" not in data:
            raise serializers.ValidationError({
                "categorie_id": "Précisez la catégorie parente des sous-catégories à associer."
            })
        if "niveau" in data and "categorie_id" not in data:
            raise serializers.ValidationError({
                "categorie_id": "Précisez à quelle catégorie associer ce niveau."
            })
        if "categorie_id" in data:
            root = Categories.objects.filter(
                pk=data["categorie_id"], parent__isnull=True,
                is_deleted=False, est_actif=True,
            ).first()
            if root is None:
                raise serializers.ValidationError({
                    "categorie_id": "La catégorie principale active est introuvable."
                })
            subids = data.get("sous_categorie_ids", [])
            if len(set(subids)) != len(subids):
                raise serializers.ValidationError({
                    "sous_categorie_ids": "Une sous-catégorie apparaît plusieurs fois."
                })
            valid = set(Categories.objects.filter(
                pk__in=subids, parent_id=root.pk,
                is_deleted=False, est_actif=True,
            ).values_list("pk", flat=True))
            if valid != set(subids):
                raise serializers.ValidationError({
                    "sous_categorie_ids": "Chaque sous-catégorie doit appartenir à la catégorie sélectionnée."
                })
        if "valeurs" in data:
            normalized = [slugify(v) for v in data["valeurs"]]
            if not all(normalized) or len(normalized) != len(set(normalized)):
                raise serializers.ValidationError({
                    "valeurs": "Les options doivent être distinctes et non vides."
                })
        return data


class OptionSerializer(serializers.Serializer):
    valeur = serializers.CharField(max_length=120, trim_whitespace=True)

    def validate_valeur(self, value):
        if not slugify(value):
            raise serializers.ValidationError("Valeur invalide.")
        return value


def _spec_payload(attr):
    links = CategorieAttribut.objects.filter(attribut=attr).select_related(
        "categorie", "categorie__parent"
    ).order_by("categorie__nom", "ordre", "pk")
    return {
        "id": attr.id,
        "code": attr.code,
        "libelle": attr.libelle,
        "type": attr.type,
        "unite": attr.unite,
        "ordre": attr.ordre,
        "actif": attr.actif,
        "utilisations": {
            "produits": SpecProduit.objects.filter(attribut=attr).count(),
            "variantes": SpecVariante.objects.filter(attribut=attr).count(),
        },
        "valeurs": list(attr.valeurs.all().order_by("valeur").values(
            "id", "valeur", "slug"
        )),
        "liaisons": [
            {
                "categorie_id": link.categorie_id,
                "categorie_nom": link.categorie.nom,
                "parent_id": link.categorie.parent_id,
                "niveau": link.niveau,  # null = ancienne association
                "obligatoire": link.obligatoire,
                "ordre": link.ordre,
            }
            for link in links
        ],
    }


def _ajouter_valeurs(attr, valeurs):
    if valeurs is None:
        return
    if valeurs and attr.type != Attribut.CHOIX:
        raise serializers.ValidationError({
            "valeurs": "Les options ne sont possibles que pour un attribut de type 'choice'."
        })
    for valeur in valeurs:
        cle = slugify(valeur)
        existing = ValeurAttribut.objects.filter(attribut=attr, slug=cle).first()
        if existing:
            if existing.valeur != valeur:
                raise serializers.ValidationError({
                    "valeurs": f"L'option '{valeur}' existe déjà sous le nom '{existing.valeur}'."
                })
        else:
            ValeurAttribut.objects.create(attribut=attr, slug=cle, valeur=valeur)


def _lier_groupes_categories(attr, data, creation=False):
    """Ajoute/met à jour plusieurs racines atomiquement avec POST/PATCH.

    La suppression d'une catégorie entière reste une action explicite via
    DELETE /specifications/<id>/liaisons/<categorie_id>/.
    """
    if "associations" in data:
        for bloc in data["associations"]:
            _lier_categories(attr, bloc, creation=creation)
    else:
        _lier_categories(attr, data, creation=creation)


def _lier_categories(attr, data, creation=False):
    """Ne modifie jamais les liaisons d'autres catégories principales."""
    if "categorie_id" not in data:
        return
    root_id = data["categorie_id"]
    subids = data.get("sous_categorie_ids", [] if creation else None)
    ids_to_add = [root_id] + ([] if subids is None else subids)

    # Une liste explicite des sous-catégories remplace uniquement les liaisons
    # enfants de CETTE catégorie. Les valeurs enregistrées restent intactes.
    if subids is not None:
        CategorieAttribut.objects.filter(
            attribut=attr, categorie__parent_id=root_id
        ).exclude(categorie_id__in=subids).delete()

    for cid in ids_to_add:
        link, created = CategorieAttribut.objects.get_or_create(
            attribut=attr, categorie_id=cid,
        )
        changed = []
        if "niveau" in data and link.niveau != data["niveau"]:
            # Une ancienne liaison (niveau=NULL) peut être classée si les
            # valeurs existantes sont compatibles. Empêcher tout reclassement
            # qui masquerait des valeurs déjà présentes sur les produits.
            has_product = SpecProduit.objects.filter(attribut=attr).exists()
            has_variant = SpecVariante.objects.filter(attribut=attr).exists()
            incompatible = (
                (data["niveau"] == "produit" and has_variant)
                or (data["niveau"] == "variante" and has_product)
            )
            if not created and (incompatible or (link.niveau is not None and (has_product or has_variant))):
                raise serializers.ValidationError({
                    "niveau": "Niveau incompatible avec des valeurs existantes."
                })
            link.niveau = data["niveau"]
            changed.append("niveau")
        elif created:
            link.niveau = data.get("niveau", "produit")
            changed.append("niveau")
        for input_name, field_name in (("obligatoire", "obligatoire"),
                                       ("ordre_liaison", "ordre")):
            if input_name in data:
                setattr(link, field_name, data[input_name])
                changed.append(field_name)
        if changed:
            link.save(update_fields=changed)


class SpecificationsListeCreationView(BaseSpecificationsView):
    def get(self, request):
        qs = Attribut.objects.all().order_by("ordre", "libelle", "id")
        active = request.query_params.get("actif", "tous")
        if active == "1":
            qs = qs.filter(actif=True)
        elif active == "0":
            qs = qs.filter(actif=False)
        elif active != "tous":
            return Response({"actif": "Utilisez 1, 0 ou tous."}, status=400)

        categorie_id = request.query_params.get("categorie_id")
        sous_categorie_id = request.query_params.get("sous_categorie_id")
        if sous_categorie_id:
            if not sous_categorie_id.isdecimal():
                return Response({"sous_categorie_id": "Identifiant invalide."}, status=400)
            qs = qs.filter(categories__categorie_id=int(sous_categorie_id))
        elif categorie_id:
            if not categorie_id.isdecimal():
                return Response({"categorie_id": "Identifiant invalide."}, status=400)
            # Afficher pour la gestion toutes les caractéristiques rattachées
            # à cette catégorie OU à une de ses sous-catégories.
            qs = qs.filter(Q(categories__categorie_id=int(categorie_id)) | Q(
                categories__categorie__parent_id=int(categorie_id)
            ))
        return Response([_spec_payload(a) for a in qs.distinct()])

    @transaction.atomic
    def post(self, request):
        ser = EcritureSpecificationSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        data = ser.validated_data
        if not data.get("libelle"):
            return Response({"libelle": "Le libellé est obligatoire."}, status=400)
        if "categorie_id" not in data and not data.get("associations"):
            return Response({"associations": "Choisissez au moins une catégorie."}, status=400)

        code = data.get("code") or slugify(data["libelle"]).replace("-", "_")
        if not code or len(code) > 80:
            return Response({"code": "Code invalide ou trop long."}, status=400)
        if Attribut.objects.filter(code=code).exists():
            return Response({"code": "Code déjà utilisé. Modifiez l'attribut existant."}, status=400)

        attr_type = data.get("type", Attribut.TEXTE)
        if data.get("valeurs") and attr_type != Attribut.CHOIX:
            return Response({"valeurs": "Les options nécessitent le type 'choice'."}, status=400)
        attr = Attribut.objects.create(
            code=code,
            libelle=data["libelle"],
            type=attr_type,
            unite=data.get("unite", ""),
            ordre=data.get("ordre", 0),
            actif=data.get("actif", True),
        )
        _lier_groupes_categories(attr, data, creation=True)
        _ajouter_valeurs(attr, data.get("valeurs"))
        return Response(_spec_payload(attr), status=status.HTTP_201_CREATED)


class SpecificationsDetailView(BaseSpecificationsView):
    def get(self, request, pk):
        attr = get_object_or_404(Attribut, pk=pk)
        return Response(_spec_payload(attr))

    @transaction.atomic
    def patch(self, request, pk):
        attr = get_object_or_404(Attribut.objects.select_for_update(), pk=pk)
        ser = EcritureSpecificationSerializer(data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        data = ser.validated_data

        if "code" in data and data["code"] != attr.code:
            return Response({
                "code": "Le code est immuable : il est déjà référencé par les produits et filtres."
            }, status=400)
        if "type" in data and data["type"] != attr.type:
            if (SpecProduit.objects.filter(attribut=attr).exists()
                    or SpecVariante.objects.filter(attribut=attr).exists()):
                return Response({
                    "type": "Type non modifiable : des produits portent déjà cette caractéristique."
                }, status=400)
            if attr.type == Attribut.CHOIX and attr.valeurs.exists():
                return Response({
                    "type": "Supprimez d'abord les options inutilisées avant de changer le type."
                }, status=400)
        new_type = data.get("type", attr.type)
        if data.get("valeurs") and new_type != Attribut.CHOIX:
            return Response({"valeurs": "Les options nécessitent le type 'choice'."}, status=400)

        changed = []
        for field in ("libelle", "type", "unite", "ordre", "actif"):
            if field in data:
                setattr(attr, field, data[field])
                changed.append(field)
        if changed:
            attr.save(update_fields=changed)
        _lier_groupes_categories(attr, data)
        _ajouter_valeurs(attr, data.get("valeurs"))
        return Response(_spec_payload(attr))

    put = patch

    @transaction.atomic
    def delete(self, request, pk):
        attr = get_object_or_404(Attribut.objects.select_for_update(), pk=pk)
        # Pas de cascade ni de suppression de specs existantes.
        if attr.actif:
            attr.actif = False
            attr.save(update_fields=["actif"])
        return Response({
            "detail": "Caractéristique désactivée sans suppression des valeurs.",
            "id": attr.id, "actif": False,
        })


class SpecificationsLiaisonDetailView(BaseSpecificationsView):
    """Dissocier une catégorie (et ses sous-catégories si c'est une racine).

    Ne supprime jamais l'attribut ni ses valeurs historiques.
    """
    @transaction.atomic
    def delete(self, request, pk, categorie_id):
        attr = get_object_or_404(Attribut.objects.select_for_update(), pk=pk)
        cat = get_object_or_404(Categories, pk=categorie_id)
        links = CategorieAttribut.objects.filter(attribut=attr)
        if cat.parent_id is None:
            links = links.filter(Q(categorie_id=cat.id) | Q(categorie__parent_id=cat.id))
        else:
            links = links.filter(categorie_id=cat.id)
        nb = links.count()
        links.delete()  # uniquement les liaisons, jamais SpecProduit/SpecVariante
        return Response({"liaisons_supprimees": nb, "attribut_id": attr.pk})


class SpecificationsOptionsListeCreationView(BaseSpecificationsView):
    def post(self, request, pk):
        attr = get_object_or_404(Attribut, pk=pk, actif=True)
        if attr.type != Attribut.CHOIX:
            return Response({"detail": "Cette caractéristique n'est pas de type choix."}, status=400)
        ser = OptionSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        valeur = ser.validated_data["valeur"]
        cle = slugify(valeur)
        if ValeurAttribut.objects.filter(attribut=attr, slug=cle).exists():
            return Response({"valeur": "Cette option existe déjà."}, status=400)
        option = ValeurAttribut.objects.create(attribut=attr, valeur=valeur, slug=cle)
        return Response({"id": option.id, "valeur": option.valeur, "slug": option.slug}, status=201)


class SpecificationsOptionsDetailView(BaseSpecificationsView):
    def patch(self, request, pk, option_id):
        attr = get_object_or_404(Attribut, pk=pk)
        opt = get_object_or_404(ValeurAttribut, pk=option_id, attribut=attr)
        ser = OptionSerializer(data=request.data)
        ser.is_valid(raise_exception=True)
        valeur = ser.validated_data["valeur"]
        if valeur != opt.valeur:
            # Garder le slug stable s'il est référencé (filtres et valeurs existantes).
            opt.valeur = valeur
            opt.save(update_fields=["valeur"])
        return Response({"id": opt.id, "valeur": opt.valeur, "slug": opt.slug})

    def delete(self, request, pk, option_id):
        attr = get_object_or_404(Attribut, pk=pk)
        opt = get_object_or_404(ValeurAttribut, pk=option_id, attribut=attr)
        if (SpecProduit.objects.filter(valeur_choice=opt).exists()
                or SpecVariante.objects.filter(valeur_choice=opt).exists()):
            return Response({
                "detail": "Option utilisée par des produits : suppression refusée."
            }, status=409)
        opt.delete()
        return Response(status=204)


class SpecificationsApplicablesView(BaseSpecificationsView):
    """Liste exacte des champs à montrer au formulaire produit.

    Sans sous-catégorie : uniquement liens de la catégorie principale.
    Avec sous-catégorie : uniquement liens explicites vers cette sous-catégorie.
    Les attributs des autres sous-catégories ne sont jamais ajoutés par défaut.
    """
    def get(self, request):
        raw_root = request.query_params.get("categorie_id", "")
        raw_sub = request.query_params.get("sous_categorie_id", "")
        if not raw_root.isdecimal():
            return Response({"categorie_id": "Requis et numérique."}, status=400)
        root = get_object_or_404(Categories, pk=int(raw_root), parent__isnull=True,
                                 is_deleted=False, est_actif=True)
        category = root
        if raw_sub:
            if not raw_sub.isdecimal():
                return Response({"sous_categorie_id": "Invalide."}, status=400)
            category = get_object_or_404(Categories, pk=int(raw_sub), parent=root,
                                         is_deleted=False, est_actif=True)
        links = list(CategorieAttribut.objects.filter(
            categorie=category, attribut__actif=True
        ).select_related("attribut").order_by("ordre", "attribut__libelle", "pk"))
        ids = [link.attribut_id for link in links if link.niveau is None]
        variant_codes = set(SpecVariante.objects.filter(attribut_id__in=ids)
                            .values_list("attribut__code", flat=True))
        product_codes = set(SpecProduit.objects.filter(attribut_id__in=ids)
                            .values_list("attribut__code", flat=True))
        prod, variants = [], []
        for link in links:
            a = link.attribut
            options = list(a.valeurs.all().values("valeur", "slug")) if a.type == Attribut.CHOIX else []
            entry = {
                "id": a.id, "code": a.code, "libelle": a.libelle,
                "type": a.type, "unite": a.unite, "options": options,
                "obligatoire": link.obligatoire, "ordre": link.ordre,
            }
            niveau = link.niveau
            if niveau is None:
                niveau = ("variante" if a.code in {"couleur", "capacite_stockage"}
                          or a.code in variant_codes and a.code not in product_codes
                          else "produit")
            (variants if niveau == "variante" else prod).append(entry)
        return Response({
            "categorie_id": root.id,
            "sous_categorie_id": category.id if category != root else None,
            "attributes_product": prod,
            "attributes_variant": variants,
        })


class SpecificationsCategoriesView(BaseSpecificationsView):
    """Liste des catégories et sous-catégories pour les menus déroulants."""
    def get(self, request):
        rows = Categories.objects.filter(
            est_actif=True, is_deleted=False
        ).order_by("nom").values("id", "nom", "slug", "parent_id")
        roots, by_id = [], {}
        for row in rows:
            entry = {**row, "sous_categories": []}
            by_id[row["id"]] = entry
        for entry in by_id.values():
            parent = by_id.get(entry["parent_id"])
            if parent:
                parent["sous_categories"].append(entry)
            else:
                roots.append(entry)
        return Response(roots)

 