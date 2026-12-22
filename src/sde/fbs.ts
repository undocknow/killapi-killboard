// @ts-nocheck
// Generated flatbuffers accessors, copied from @eveshipfit/sde-loader (EVEShipFit, MIT).
/* eslint-disable */
import * as flatbuffers from "flatbuffers";
// src/generated/names/eve/names.ts
var SdeNames$1 = class SdeNames$1 {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	static getRootAsNames(bb, obj) {
		return (obj || new SdeNames$1()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	static getSizePrefixedRootAsNames(bb, obj) {
		bb.setPosition(bb.position() + flatbuffers.SIZE_PREFIX_LENGTH);
		return (obj || new SdeNames$1()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	static bufferHasIdentifier(bb) {
		return bb.__has_identifier("ESFN");
	}
	buildNumber() {
		const offset = this.bb.__offset(this.bb_pos, 4);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	names(index, optionalEncoding) {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? this.bb.__string(this.bb.__vector(this.bb_pos + offset) + index * 4, optionalEncoding) : null;
	}
	namesLength() {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	typeIds(index) {
		const offset = this.bb.__offset(this.bb_pos, 8);
		return offset ? this.bb.readInt32(this.bb.__vector(this.bb_pos + offset) + index * 4) : 0;
	}
	typeIdsLength() {
		const offset = this.bb.__offset(this.bb_pos, 8);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	typeIdsArray() {
		const offset = this.bb.__offset(this.bb_pos, 8);
		return offset ? new Int32Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + offset), this.bb.__vector_len(this.bb_pos + offset)) : null;
	}
	releaseDate(optionalEncoding) {
		const offset = this.bb.__offset(this.bb_pos, 10);
		return offset ? this.bb.__string(this.bb_pos + offset, optionalEncoding) : null;
	}
	static startNames(builder) {
		builder.startObject(4);
	}
	static addBuildNumber(builder, buildNumber) {
		builder.addFieldInt32(0, buildNumber, 0);
	}
	static addNames(builder, namesOffset) {
		builder.addFieldOffset(1, namesOffset, 0);
	}
	static createNamesVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addOffset(data[i]);
		return builder.endVector();
	}
	static startNamesVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static addTypeIds(builder, typeIdsOffset) {
		builder.addFieldOffset(2, typeIdsOffset, 0);
	}
	static createTypeIdsVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addInt32(data[i]);
		return builder.endVector();
	}
	static startTypeIdsVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static addReleaseDate(builder, releaseDateOffset) {
		builder.addFieldOffset(3, releaseDateOffset, 0);
	}
	static endNames(builder) {
		const offset = builder.endObject();
		builder.requiredField(offset, 6);
		builder.requiredField(offset, 8);
		return offset;
	}
	static finishNamesBuffer(builder, offset) {
		builder.finish(offset, "ESFN");
	}
	static finishSizePrefixedNamesBuffer(builder, offset) {
		builder.finish(offset, "ESFN", true);
	}
	static createNames(builder, buildNumber, namesOffset, typeIdsOffset, releaseDateOffset) {
		SdeNames$1.startNames(builder);
		SdeNames$1.addBuildNumber(builder, buildNumber);
		SdeNames$1.addNames(builder, namesOffset);
		SdeNames$1.addTypeIds(builder, typeIdsOffset);
		SdeNames$1.addReleaseDate(builder, releaseDateOffset);
		return SdeNames$1.endNames(builder);
	}
};
// src/generated/sde/eve/category.ts
var Category = class Category {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	static getRootAsCategory(bb, obj) {
		return (obj || new Category()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	static getSizePrefixedRootAsCategory(bb, obj) {
		bb.setPosition(bb.position() + flatbuffers.SIZE_PREFIX_LENGTH);
		return (obj || new Category()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	id() {
		const offset = this.bb.__offset(this.bb_pos, 4);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	name(optionalEncoding) {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? this.bb.__string(this.bb_pos + offset, optionalEncoding) : null;
	}
	published() {
		const offset = this.bb.__offset(this.bb_pos, 8);
		return offset ? !!this.bb.readInt8(this.bb_pos + offset) : false;
	}
	static startCategory(builder) {
		builder.startObject(3);
	}
	static addId(builder, id) {
		builder.addFieldInt32(0, id, 0);
	}
	static addName(builder, nameOffset) {
		builder.addFieldOffset(1, nameOffset, 0);
	}
	static addPublished(builder, published) {
		builder.addFieldInt8(2, +published, 0);
	}
	static endCategory(builder) {
		const offset = builder.endObject();
		builder.requiredField(offset, 6);
		return offset;
	}
	static createCategory(builder, id, nameOffset, published) {
		Category.startCategory(builder);
		Category.addId(builder, id);
		Category.addName(builder, nameOffset);
		Category.addPublished(builder, published);
		return Category.endCategory(builder);
	}
};
// src/generated/sde/eve/dbuff-modifier.ts
var DbuffModifier = class {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	func() {
		return this.bb.readInt8(this.bb_pos);
	}
	modifiedAttributeId() {
		return this.bb.readInt32(this.bb_pos + 4);
	}
	groupId() {
		return this.bb.readInt32(this.bb_pos + 8);
	}
	skillTypeId() {
		return this.bb.readInt32(this.bb_pos + 12);
	}
	static sizeOf() {
		return 16;
	}
	static createDbuffModifier(builder, func, modified_attribute_id, group_id, skill_type_id) {
		builder.prep(4, 16);
		builder.writeInt32(skill_type_id);
		builder.writeInt32(group_id);
		builder.writeInt32(modified_attribute_id);
		builder.pad(3);
		builder.writeInt8(func);
		return builder.offset();
	}
};
// src/generated/sde/eve/dbuff-collection.ts
var DbuffCollection = class DbuffCollection {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	static getRootAsDbuffCollection(bb, obj) {
		return (obj || new DbuffCollection()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	static getSizePrefixedRootAsDbuffCollection(bb, obj) {
		bb.setPosition(bb.position() + flatbuffers.SIZE_PREFIX_LENGTH);
		return (obj || new DbuffCollection()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	id() {
		const offset = this.bb.__offset(this.bb_pos, 4);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	displayName(optionalEncoding) {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? this.bb.__string(this.bb_pos + offset, optionalEncoding) : null;
	}
	aggregateMode() {
		const offset = this.bb.__offset(this.bb_pos, 8);
		return offset ? this.bb.readInt8(this.bb_pos + offset) : 0;
	}
	operation() {
		const offset = this.bb.__offset(this.bb_pos, 10);
		return offset ? this.bb.readInt8(this.bb_pos + offset) : 0;
	}
	display() {
		const offset = this.bb.__offset(this.bb_pos, 12);
		return offset ? this.bb.readInt8(this.bb_pos + offset) : 0;
	}
	modifiers(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 14);
		return offset ? (obj || new DbuffModifier()).__init(this.bb.__vector(this.bb_pos + offset) + index * 16, this.bb) : null;
	}
	modifiersLength() {
		const offset = this.bb.__offset(this.bb_pos, 14);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	static startDbuffCollection(builder) {
		builder.startObject(6);
	}
	static addId(builder, id) {
		builder.addFieldInt32(0, id, 0);
	}
	static addDisplayName(builder, displayNameOffset) {
		builder.addFieldOffset(1, displayNameOffset, 0);
	}
	static addAggregateMode(builder, aggregateMode) {
		builder.addFieldInt8(2, aggregateMode, 0);
	}
	static addOperation(builder, operation) {
		builder.addFieldInt8(3, operation, 0);
	}
	static addDisplay(builder, display) {
		builder.addFieldInt8(4, display, 0);
	}
	static addModifiers(builder, modifiersOffset) {
		builder.addFieldOffset(5, modifiersOffset, 0);
	}
	static startModifiersVector(builder, numElems) {
		builder.startVector(16, numElems, 4);
	}
	static endDbuffCollection(builder) {
		return builder.endObject();
	}
	static createDbuffCollection(builder, id, displayNameOffset, aggregateMode, operation, display, modifiersOffset) {
		DbuffCollection.startDbuffCollection(builder);
		DbuffCollection.addId(builder, id);
		DbuffCollection.addDisplayName(builder, displayNameOffset);
		DbuffCollection.addAggregateMode(builder, aggregateMode);
		DbuffCollection.addOperation(builder, operation);
		DbuffCollection.addDisplay(builder, display);
		DbuffCollection.addModifiers(builder, modifiersOffset);
		return DbuffCollection.endDbuffCollection(builder);
	}
};
// src/generated/sde/eve/dogma-attribute.ts
var DogmaAttribute = class DogmaAttribute {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	static getRootAsDogmaAttribute(bb, obj) {
		return (obj || new DogmaAttribute()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	static getSizePrefixedRootAsDogmaAttribute(bb, obj) {
		bb.setPosition(bb.position() + flatbuffers.SIZE_PREFIX_LENGTH);
		return (obj || new DogmaAttribute()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	id() {
		const offset = this.bb.__offset(this.bb_pos, 4);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	name(optionalEncoding) {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? this.bb.__string(this.bb_pos + offset, optionalEncoding) : null;
	}
	displayName(optionalEncoding) {
		const offset = this.bb.__offset(this.bb_pos, 8);
		return offset ? this.bb.__string(this.bb_pos + offset, optionalEncoding) : null;
	}
	defaultValue() {
		const offset = this.bb.__offset(this.bb_pos, 10);
		return offset ? this.bb.readFloat32(this.bb_pos + offset) : 0;
	}
	highIsGood() {
		const offset = this.bb.__offset(this.bb_pos, 12);
		return offset ? !!this.bb.readInt8(this.bb_pos + offset) : false;
	}
	stackable() {
		const offset = this.bb.__offset(this.bb_pos, 14);
		return offset ? !!this.bb.readInt8(this.bb_pos + offset) : false;
	}
	published() {
		const offset = this.bb.__offset(this.bb_pos, 16);
		return offset ? !!this.bb.readInt8(this.bb_pos + offset) : false;
	}
	unitId() {
		const offset = this.bb.__offset(this.bb_pos, 18);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	minAttributeId() {
		const offset = this.bb.__offset(this.bb_pos, 20);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	maxAttributeId() {
		const offset = this.bb.__offset(this.bb_pos, 22);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	categoryId() {
		const offset = this.bb.__offset(this.bb_pos, 24);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	iconId() {
		const offset = this.bb.__offset(this.bb_pos, 26);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	static startDogmaAttribute(builder) {
		builder.startObject(12);
	}
	static addId(builder, id) {
		builder.addFieldInt32(0, id, 0);
	}
	static addName(builder, nameOffset) {
		builder.addFieldOffset(1, nameOffset, 0);
	}
	static addDisplayName(builder, displayNameOffset) {
		builder.addFieldOffset(2, displayNameOffset, 0);
	}
	static addDefaultValue(builder, defaultValue) {
		builder.addFieldFloat32(3, defaultValue, 0);
	}
	static addHighIsGood(builder, highIsGood) {
		builder.addFieldInt8(4, +highIsGood, 0);
	}
	static addStackable(builder, stackable) {
		builder.addFieldInt8(5, +stackable, 0);
	}
	static addPublished(builder, published) {
		builder.addFieldInt8(6, +published, 0);
	}
	static addUnitId(builder, unitId) {
		builder.addFieldInt32(7, unitId, 0);
	}
	static addMinAttributeId(builder, minAttributeId) {
		builder.addFieldInt32(8, minAttributeId, 0);
	}
	static addMaxAttributeId(builder, maxAttributeId) {
		builder.addFieldInt32(9, maxAttributeId, 0);
	}
	static addCategoryId(builder, categoryId) {
		builder.addFieldInt32(10, categoryId, 0);
	}
	static addIconId(builder, iconId) {
		builder.addFieldInt32(11, iconId, 0);
	}
	static endDogmaAttribute(builder) {
		const offset = builder.endObject();
		builder.requiredField(offset, 6);
		return offset;
	}
	static createDogmaAttribute(builder, id, nameOffset, displayNameOffset, defaultValue, highIsGood, stackable, published, unitId, minAttributeId, maxAttributeId, categoryId, iconId) {
		DogmaAttribute.startDogmaAttribute(builder);
		DogmaAttribute.addId(builder, id);
		DogmaAttribute.addName(builder, nameOffset);
		DogmaAttribute.addDisplayName(builder, displayNameOffset);
		DogmaAttribute.addDefaultValue(builder, defaultValue);
		DogmaAttribute.addHighIsGood(builder, highIsGood);
		DogmaAttribute.addStackable(builder, stackable);
		DogmaAttribute.addPublished(builder, published);
		DogmaAttribute.addUnitId(builder, unitId);
		DogmaAttribute.addMinAttributeId(builder, minAttributeId);
		DogmaAttribute.addMaxAttributeId(builder, maxAttributeId);
		DogmaAttribute.addCategoryId(builder, categoryId);
		DogmaAttribute.addIconId(builder, iconId);
		return DogmaAttribute.endDogmaAttribute(builder);
	}
};
// src/generated/sde/eve/dogma-attribute-category.ts
var DogmaAttributeCategory = class DogmaAttributeCategory {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	static getRootAsDogmaAttributeCategory(bb, obj) {
		return (obj || new DogmaAttributeCategory()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	static getSizePrefixedRootAsDogmaAttributeCategory(bb, obj) {
		bb.setPosition(bb.position() + flatbuffers.SIZE_PREFIX_LENGTH);
		return (obj || new DogmaAttributeCategory()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	id() {
		const offset = this.bb.__offset(this.bb_pos, 4);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	name(optionalEncoding) {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? this.bb.__string(this.bb_pos + offset, optionalEncoding) : null;
	}
	static startDogmaAttributeCategory(builder) {
		builder.startObject(2);
	}
	static addId(builder, id) {
		builder.addFieldInt32(0, id, 0);
	}
	static addName(builder, nameOffset) {
		builder.addFieldOffset(1, nameOffset, 0);
	}
	static endDogmaAttributeCategory(builder) {
		const offset = builder.endObject();
		builder.requiredField(offset, 6);
		return offset;
	}
	static createDogmaAttributeCategory(builder, id, nameOffset) {
		DogmaAttributeCategory.startDogmaAttributeCategory(builder);
		DogmaAttributeCategory.addId(builder, id);
		DogmaAttributeCategory.addName(builder, nameOffset);
		return DogmaAttributeCategory.endDogmaAttributeCategory(builder);
	}
};
// src/generated/sde/eve/modifier.ts
var Modifier = class {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	domain() {
		return this.bb.readInt8(this.bb_pos);
	}
	func() {
		return this.bb.readInt8(this.bb_pos + 1);
	}
	operation() {
		return this.bb.readInt8(this.bb_pos + 2);
	}
	modifiedAttributeId() {
		return this.bb.readInt32(this.bb_pos + 4);
	}
	modifyingAttributeId() {
		return this.bb.readInt32(this.bb_pos + 8);
	}
	groupId() {
		return this.bb.readInt32(this.bb_pos + 12);
	}
	skillTypeId() {
		return this.bb.readInt32(this.bb_pos + 16);
	}
	static sizeOf() {
		return 20;
	}
	static createModifier(builder, domain, func, operation, modified_attribute_id, modifying_attribute_id, group_id, skill_type_id) {
		builder.prep(4, 20);
		builder.writeInt32(skill_type_id);
		builder.writeInt32(group_id);
		builder.writeInt32(modifying_attribute_id);
		builder.writeInt32(modified_attribute_id);
		builder.pad(1);
		builder.writeInt8(operation);
		builder.writeInt8(func);
		builder.writeInt8(domain);
		return builder.offset();
	}
};
// src/generated/sde/eve/dogma-effect.ts
var DogmaEffect = class DogmaEffect {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	static getRootAsDogmaEffect(bb, obj) {
		return (obj || new DogmaEffect()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	static getSizePrefixedRootAsDogmaEffect(bb, obj) {
		bb.setPosition(bb.position() + flatbuffers.SIZE_PREFIX_LENGTH);
		return (obj || new DogmaEffect()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	id() {
		const offset = this.bb.__offset(this.bb_pos, 4);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	name(optionalEncoding) {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? this.bb.__string(this.bb_pos + offset, optionalEncoding) : null;
	}
	displayName(optionalEncoding) {
		const offset = this.bb.__offset(this.bb_pos, 8);
		return offset ? this.bb.__string(this.bb_pos + offset, optionalEncoding) : null;
	}
	effectCategory() {
		const offset = this.bb.__offset(this.bb_pos, 10);
		return offset ? this.bb.readInt8(this.bb_pos + offset) : 0;
	}
	published() {
		const offset = this.bb.__offset(this.bb_pos, 12);
		return offset ? !!this.bb.readInt8(this.bb_pos + offset) : false;
	}
	electronicChance() {
		const offset = this.bb.__offset(this.bb_pos, 14);
		return offset ? !!this.bb.readInt8(this.bb_pos + offset) : false;
	}
	isAssistance() {
		const offset = this.bb.__offset(this.bb_pos, 16);
		return offset ? !!this.bb.readInt8(this.bb_pos + offset) : false;
	}
	isOffensive() {
		const offset = this.bb.__offset(this.bb_pos, 18);
		return offset ? !!this.bb.readInt8(this.bb_pos + offset) : false;
	}
	isWarpSafe() {
		const offset = this.bb.__offset(this.bb_pos, 20);
		return offset ? !!this.bb.readInt8(this.bb_pos + offset) : false;
	}
	propulsionChance() {
		const offset = this.bb.__offset(this.bb_pos, 22);
		return offset ? !!this.bb.readInt8(this.bb_pos + offset) : false;
	}
	rangeChance() {
		const offset = this.bb.__offset(this.bb_pos, 24);
		return offset ? !!this.bb.readInt8(this.bb_pos + offset) : false;
	}
	disallowAutoRepeat() {
		const offset = this.bb.__offset(this.bb_pos, 26);
		return offset ? !!this.bb.readInt8(this.bb_pos + offset) : false;
	}
	dischargeAttributeId() {
		const offset = this.bb.__offset(this.bb_pos, 28);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	durationAttributeId() {
		const offset = this.bb.__offset(this.bb_pos, 30);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	falloffAttributeId() {
		const offset = this.bb.__offset(this.bb_pos, 32);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	fittingUsageChanceAttributeId() {
		const offset = this.bb.__offset(this.bb_pos, 34);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	rangeAttributeId() {
		const offset = this.bb.__offset(this.bb_pos, 36);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	resistanceAttributeId() {
		const offset = this.bb.__offset(this.bb_pos, 38);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	trackingSpeedAttributeId() {
		const offset = this.bb.__offset(this.bb_pos, 40);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	modifiers(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 42);
		return offset ? (obj || new Modifier()).__init(this.bb.__vector(this.bb_pos + offset) + index * 20, this.bb) : null;
	}
	modifiersLength() {
		const offset = this.bb.__offset(this.bb_pos, 42);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	iconId() {
		const offset = this.bb.__offset(this.bb_pos, 44);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	static startDogmaEffect(builder) {
		builder.startObject(21);
	}
	static addId(builder, id) {
		builder.addFieldInt32(0, id, 0);
	}
	static addName(builder, nameOffset) {
		builder.addFieldOffset(1, nameOffset, 0);
	}
	static addDisplayName(builder, displayNameOffset) {
		builder.addFieldOffset(2, displayNameOffset, 0);
	}
	static addEffectCategory(builder, effectCategory) {
		builder.addFieldInt8(3, effectCategory, 0);
	}
	static addPublished(builder, published) {
		builder.addFieldInt8(4, +published, 0);
	}
	static addElectronicChance(builder, electronicChance) {
		builder.addFieldInt8(5, +electronicChance, 0);
	}
	static addIsAssistance(builder, isAssistance) {
		builder.addFieldInt8(6, +isAssistance, 0);
	}
	static addIsOffensive(builder, isOffensive) {
		builder.addFieldInt8(7, +isOffensive, 0);
	}
	static addIsWarpSafe(builder, isWarpSafe) {
		builder.addFieldInt8(8, +isWarpSafe, 0);
	}
	static addPropulsionChance(builder, propulsionChance) {
		builder.addFieldInt8(9, +propulsionChance, 0);
	}
	static addRangeChance(builder, rangeChance) {
		builder.addFieldInt8(10, +rangeChance, 0);
	}
	static addDisallowAutoRepeat(builder, disallowAutoRepeat) {
		builder.addFieldInt8(11, +disallowAutoRepeat, 0);
	}
	static addDischargeAttributeId(builder, dischargeAttributeId) {
		builder.addFieldInt32(12, dischargeAttributeId, 0);
	}
	static addDurationAttributeId(builder, durationAttributeId) {
		builder.addFieldInt32(13, durationAttributeId, 0);
	}
	static addFalloffAttributeId(builder, falloffAttributeId) {
		builder.addFieldInt32(14, falloffAttributeId, 0);
	}
	static addFittingUsageChanceAttributeId(builder, fittingUsageChanceAttributeId) {
		builder.addFieldInt32(15, fittingUsageChanceAttributeId, 0);
	}
	static addRangeAttributeId(builder, rangeAttributeId) {
		builder.addFieldInt32(16, rangeAttributeId, 0);
	}
	static addResistanceAttributeId(builder, resistanceAttributeId) {
		builder.addFieldInt32(17, resistanceAttributeId, 0);
	}
	static addTrackingSpeedAttributeId(builder, trackingSpeedAttributeId) {
		builder.addFieldInt32(18, trackingSpeedAttributeId, 0);
	}
	static addModifiers(builder, modifiersOffset) {
		builder.addFieldOffset(19, modifiersOffset, 0);
	}
	static startModifiersVector(builder, numElems) {
		builder.startVector(20, numElems, 4);
	}
	static addIconId(builder, iconId) {
		builder.addFieldInt32(20, iconId, 0);
	}
	static endDogmaEffect(builder) {
		const offset = builder.endObject();
		builder.requiredField(offset, 6);
		return offset;
	}
	static createDogmaEffect(builder, id, nameOffset, displayNameOffset, effectCategory, published, electronicChance, isAssistance, isOffensive, isWarpSafe, propulsionChance, rangeChance, disallowAutoRepeat, dischargeAttributeId, durationAttributeId, falloffAttributeId, fittingUsageChanceAttributeId, rangeAttributeId, resistanceAttributeId, trackingSpeedAttributeId, modifiersOffset, iconId) {
		DogmaEffect.startDogmaEffect(builder);
		DogmaEffect.addId(builder, id);
		DogmaEffect.addName(builder, nameOffset);
		DogmaEffect.addDisplayName(builder, displayNameOffset);
		DogmaEffect.addEffectCategory(builder, effectCategory);
		DogmaEffect.addPublished(builder, published);
		DogmaEffect.addElectronicChance(builder, electronicChance);
		DogmaEffect.addIsAssistance(builder, isAssistance);
		DogmaEffect.addIsOffensive(builder, isOffensive);
		DogmaEffect.addIsWarpSafe(builder, isWarpSafe);
		DogmaEffect.addPropulsionChance(builder, propulsionChance);
		DogmaEffect.addRangeChance(builder, rangeChance);
		DogmaEffect.addDisallowAutoRepeat(builder, disallowAutoRepeat);
		DogmaEffect.addDischargeAttributeId(builder, dischargeAttributeId);
		DogmaEffect.addDurationAttributeId(builder, durationAttributeId);
		DogmaEffect.addFalloffAttributeId(builder, falloffAttributeId);
		DogmaEffect.addFittingUsageChanceAttributeId(builder, fittingUsageChanceAttributeId);
		DogmaEffect.addRangeAttributeId(builder, rangeAttributeId);
		DogmaEffect.addResistanceAttributeId(builder, resistanceAttributeId);
		DogmaEffect.addTrackingSpeedAttributeId(builder, trackingSpeedAttributeId);
		DogmaEffect.addModifiers(builder, modifiersOffset);
		DogmaEffect.addIconId(builder, iconId);
		return DogmaEffect.endDogmaEffect(builder);
	}
};
// src/generated/sde/eve/dogma-unit.ts
var DogmaUnit = class DogmaUnit {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	static getRootAsDogmaUnit(bb, obj) {
		return (obj || new DogmaUnit()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	static getSizePrefixedRootAsDogmaUnit(bb, obj) {
		bb.setPosition(bb.position() + flatbuffers.SIZE_PREFIX_LENGTH);
		return (obj || new DogmaUnit()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	id() {
		const offset = this.bb.__offset(this.bb_pos, 4);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	name(optionalEncoding) {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? this.bb.__string(this.bb_pos + offset, optionalEncoding) : null;
	}
	displayName(optionalEncoding) {
		const offset = this.bb.__offset(this.bb_pos, 8);
		return offset ? this.bb.__string(this.bb_pos + offset, optionalEncoding) : null;
	}
	static startDogmaUnit(builder) {
		builder.startObject(3);
	}
	static addId(builder, id) {
		builder.addFieldInt32(0, id, 0);
	}
	static addName(builder, nameOffset) {
		builder.addFieldOffset(1, nameOffset, 0);
	}
	static addDisplayName(builder, displayNameOffset) {
		builder.addFieldOffset(2, displayNameOffset, 0);
	}
	static endDogmaUnit(builder) {
		const offset = builder.endObject();
		builder.requiredField(offset, 6);
		return offset;
	}
	static createDogmaUnit(builder, id, nameOffset, displayNameOffset) {
		DogmaUnit.startDogmaUnit(builder);
		DogmaUnit.addId(builder, id);
		DogmaUnit.addName(builder, nameOffset);
		DogmaUnit.addDisplayName(builder, displayNameOffset);
		return DogmaUnit.endDogmaUnit(builder);
	}
};
// src/generated/sde/eve/fighter-ability.ts
var FighterAbility = class FighterAbility {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	static getRootAsFighterAbility(bb, obj) {
		return (obj || new FighterAbility()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	static getSizePrefixedRootAsFighterAbility(bb, obj) {
		bb.setPosition(bb.position() + flatbuffers.SIZE_PREFIX_LENGTH);
		return (obj || new FighterAbility()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	id() {
		const offset = this.bb.__offset(this.bb_pos, 4);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	name(optionalEncoding) {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? this.bb.__string(this.bb_pos + offset, optionalEncoding) : null;
	}
	effectId() {
		const offset = this.bb.__offset(this.bb_pos, 8);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	static startFighterAbility(builder) {
		builder.startObject(3);
	}
	static addId(builder, id) {
		builder.addFieldInt32(0, id, 0);
	}
	static addName(builder, nameOffset) {
		builder.addFieldOffset(1, nameOffset, 0);
	}
	static addEffectId(builder, effectId) {
		builder.addFieldInt32(2, effectId, 0);
	}
	static endFighterAbility(builder) {
		const offset = builder.endObject();
		builder.requiredField(offset, 6);
		return offset;
	}
	static createFighterAbility(builder, id, nameOffset, effectId) {
		FighterAbility.startFighterAbility(builder);
		FighterAbility.addId(builder, id);
		FighterAbility.addName(builder, nameOffset);
		FighterAbility.addEffectId(builder, effectId);
		return FighterAbility.endFighterAbility(builder);
	}
};
// src/generated/sde/eve/group.ts
var Group = class Group {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	static getRootAsGroup(bb, obj) {
		return (obj || new Group()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	static getSizePrefixedRootAsGroup(bb, obj) {
		bb.setPosition(bb.position() + flatbuffers.SIZE_PREFIX_LENGTH);
		return (obj || new Group()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	id() {
		const offset = this.bb.__offset(this.bb_pos, 4);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	name(optionalEncoding) {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? this.bb.__string(this.bb_pos + offset, optionalEncoding) : null;
	}
	categoryId() {
		const offset = this.bb.__offset(this.bb_pos, 8);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	published() {
		const offset = this.bb.__offset(this.bb_pos, 10);
		return offset ? !!this.bb.readInt8(this.bb_pos + offset) : false;
	}
	typeIds(index) {
		const offset = this.bb.__offset(this.bb_pos, 12);
		return offset ? this.bb.readInt32(this.bb.__vector(this.bb_pos + offset) + index * 4) : 0;
	}
	typeIdsLength() {
		const offset = this.bb.__offset(this.bb_pos, 12);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	typeIdsArray() {
		const offset = this.bb.__offset(this.bb_pos, 12);
		return offset ? new Int32Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + offset), this.bb.__vector_len(this.bb_pos + offset)) : null;
	}
	static startGroup(builder) {
		builder.startObject(5);
	}
	static addId(builder, id) {
		builder.addFieldInt32(0, id, 0);
	}
	static addName(builder, nameOffset) {
		builder.addFieldOffset(1, nameOffset, 0);
	}
	static addCategoryId(builder, categoryId) {
		builder.addFieldInt32(2, categoryId, 0);
	}
	static addPublished(builder, published) {
		builder.addFieldInt8(3, +published, 0);
	}
	static addTypeIds(builder, typeIdsOffset) {
		builder.addFieldOffset(4, typeIdsOffset, 0);
	}
	static createTypeIdsVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addInt32(data[i]);
		return builder.endVector();
	}
	static startTypeIdsVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static endGroup(builder) {
		const offset = builder.endObject();
		builder.requiredField(offset, 6);
		return offset;
	}
	static createGroup(builder, id, nameOffset, categoryId, published, typeIdsOffset) {
		Group.startGroup(builder);
		Group.addId(builder, id);
		Group.addName(builder, nameOffset);
		Group.addCategoryId(builder, categoryId);
		Group.addPublished(builder, published);
		Group.addTypeIds(builder, typeIdsOffset);
		return Group.endGroup(builder);
	}
};
// src/generated/sde/eve/market-group.ts
var MarketGroup = class MarketGroup {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	static getRootAsMarketGroup(bb, obj) {
		return (obj || new MarketGroup()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	static getSizePrefixedRootAsMarketGroup(bb, obj) {
		bb.setPosition(bb.position() + flatbuffers.SIZE_PREFIX_LENGTH);
		return (obj || new MarketGroup()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	id() {
		const offset = this.bb.__offset(this.bb_pos, 4);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	name(optionalEncoding) {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? this.bb.__string(this.bb_pos + offset, optionalEncoding) : null;
	}
	parentGroupId() {
		const offset = this.bb.__offset(this.bb_pos, 8);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	typeIds(index) {
		const offset = this.bb.__offset(this.bb_pos, 10);
		return offset ? this.bb.readInt32(this.bb.__vector(this.bb_pos + offset) + index * 4) : 0;
	}
	typeIdsLength() {
		const offset = this.bb.__offset(this.bb_pos, 10);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	typeIdsArray() {
		const offset = this.bb.__offset(this.bb_pos, 10);
		return offset ? new Int32Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + offset), this.bb.__vector_len(this.bb_pos + offset)) : null;
	}
	static startMarketGroup(builder) {
		builder.startObject(4);
	}
	static addId(builder, id) {
		builder.addFieldInt32(0, id, 0);
	}
	static addName(builder, nameOffset) {
		builder.addFieldOffset(1, nameOffset, 0);
	}
	static addParentGroupId(builder, parentGroupId) {
		builder.addFieldInt32(2, parentGroupId, 0);
	}
	static addTypeIds(builder, typeIdsOffset) {
		builder.addFieldOffset(3, typeIdsOffset, 0);
	}
	static createTypeIdsVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addInt32(data[i]);
		return builder.endVector();
	}
	static startTypeIdsVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static endMarketGroup(builder) {
		const offset = builder.endObject();
		builder.requiredField(offset, 6);
		return offset;
	}
	static createMarketGroup(builder, id, nameOffset, parentGroupId, typeIdsOffset) {
		MarketGroup.startMarketGroup(builder);
		MarketGroup.addId(builder, id);
		MarketGroup.addName(builder, nameOffset);
		MarketGroup.addParentGroupId(builder, parentGroupId);
		MarketGroup.addTypeIds(builder, typeIdsOffset);
		return MarketGroup.endMarketGroup(builder);
	}
};
// src/generated/sde/eve/meta-group.ts
var MetaGroup = class MetaGroup {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	static getRootAsMetaGroup(bb, obj) {
		return (obj || new MetaGroup()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	static getSizePrefixedRootAsMetaGroup(bb, obj) {
		bb.setPosition(bb.position() + flatbuffers.SIZE_PREFIX_LENGTH);
		return (obj || new MetaGroup()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	id() {
		const offset = this.bb.__offset(this.bb_pos, 4);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	name(optionalEncoding) {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? this.bb.__string(this.bb_pos + offset, optionalEncoding) : null;
	}
	static startMetaGroup(builder) {
		builder.startObject(2);
	}
	static addId(builder, id) {
		builder.addFieldInt32(0, id, 0);
	}
	static addName(builder, nameOffset) {
		builder.addFieldOffset(1, nameOffset, 0);
	}
	static endMetaGroup(builder) {
		const offset = builder.endObject();
		builder.requiredField(offset, 6);
		return offset;
	}
	static createMetaGroup(builder, id, nameOffset) {
		MetaGroup.startMetaGroup(builder);
		MetaGroup.addId(builder, id);
		MetaGroup.addName(builder, nameOffset);
		return MetaGroup.endMetaGroup(builder);
	}
};
// src/generated/sde/eve/mutaplasmid-attribute.ts
var MutaplasmidAttribute = class {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	attributeId() {
		return this.bb.readInt32(this.bb_pos);
	}
	min() {
		return this.bb.readFloat32(this.bb_pos + 4);
	}
	max() {
		return this.bb.readFloat32(this.bb_pos + 8);
	}
	static sizeOf() {
		return 12;
	}
	static createMutaplasmidAttribute(builder, attribute_id, min, max) {
		builder.prep(4, 12);
		builder.writeFloat32(max);
		builder.writeFloat32(min);
		builder.writeInt32(attribute_id);
		return builder.offset();
	}
};
// src/generated/sde/eve/mutaplasmid-mapping.ts
var MutaplasmidMapping = class MutaplasmidMapping {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	static getRootAsMutaplasmidMapping(bb, obj) {
		return (obj || new MutaplasmidMapping()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	static getSizePrefixedRootAsMutaplasmidMapping(bb, obj) {
		bb.setPosition(bb.position() + flatbuffers.SIZE_PREFIX_LENGTH);
		return (obj || new MutaplasmidMapping()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	applicableTypeIds(index) {
		const offset = this.bb.__offset(this.bb_pos, 4);
		return offset ? this.bb.readInt32(this.bb.__vector(this.bb_pos + offset) + index * 4) : 0;
	}
	applicableTypeIdsLength() {
		const offset = this.bb.__offset(this.bb_pos, 4);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	applicableTypeIdsArray() {
		const offset = this.bb.__offset(this.bb_pos, 4);
		return offset ? new Int32Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + offset), this.bb.__vector_len(this.bb_pos + offset)) : null;
	}
	resultingTypeId() {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	static startMutaplasmidMapping(builder) {
		builder.startObject(2);
	}
	static addApplicableTypeIds(builder, applicableTypeIdsOffset) {
		builder.addFieldOffset(0, applicableTypeIdsOffset, 0);
	}
	static createApplicableTypeIdsVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addInt32(data[i]);
		return builder.endVector();
	}
	static startApplicableTypeIdsVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static addResultingTypeId(builder, resultingTypeId) {
		builder.addFieldInt32(1, resultingTypeId, 0);
	}
	static endMutaplasmidMapping(builder) {
		return builder.endObject();
	}
	static createMutaplasmidMapping(builder, applicableTypeIdsOffset, resultingTypeId) {
		MutaplasmidMapping.startMutaplasmidMapping(builder);
		MutaplasmidMapping.addApplicableTypeIds(builder, applicableTypeIdsOffset);
		MutaplasmidMapping.addResultingTypeId(builder, resultingTypeId);
		return MutaplasmidMapping.endMutaplasmidMapping(builder);
	}
};
// src/generated/sde/eve/mutaplasmid.ts
var Mutaplasmid = class Mutaplasmid {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	static getRootAsMutaplasmid(bb, obj) {
		return (obj || new Mutaplasmid()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	static getSizePrefixedRootAsMutaplasmid(bb, obj) {
		bb.setPosition(bb.position() + flatbuffers.SIZE_PREFIX_LENGTH);
		return (obj || new Mutaplasmid()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	id() {
		const offset = this.bb.__offset(this.bb_pos, 4);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	attributes(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? (obj || new MutaplasmidAttribute()).__init(this.bb.__vector(this.bb_pos + offset) + index * 12, this.bb) : null;
	}
	attributesLength() {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	mappings(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 8);
		return offset ? (obj || new MutaplasmidMapping()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + offset) + index * 4), this.bb) : null;
	}
	mappingsLength() {
		const offset = this.bb.__offset(this.bb_pos, 8);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	static startMutaplasmid(builder) {
		builder.startObject(3);
	}
	static addId(builder, id) {
		builder.addFieldInt32(0, id, 0);
	}
	static addAttributes(builder, attributesOffset) {
		builder.addFieldOffset(1, attributesOffset, 0);
	}
	static startAttributesVector(builder, numElems) {
		builder.startVector(12, numElems, 4);
	}
	static addMappings(builder, mappingsOffset) {
		builder.addFieldOffset(2, mappingsOffset, 0);
	}
	static createMappingsVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addOffset(data[i]);
		return builder.endVector();
	}
	static startMappingsVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static endMutaplasmid(builder) {
		return builder.endObject();
	}
	static createMutaplasmid(builder, id, attributesOffset, mappingsOffset) {
		Mutaplasmid.startMutaplasmid(builder);
		Mutaplasmid.addId(builder, id);
		Mutaplasmid.addAttributes(builder, attributesOffset);
		Mutaplasmid.addMappings(builder, mappingsOffset);
		return Mutaplasmid.endMutaplasmid(builder);
	}
};
// src/generated/sde/eve/type-dogma-attribute.ts
var TypeDogmaAttribute = class {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	attributeId() {
		return this.bb.readInt32(this.bb_pos);
	}
	value() {
		return this.bb.readFloat32(this.bb_pos + 4);
	}
	static sizeOf() {
		return 8;
	}
	static createTypeDogmaAttribute(builder, attribute_id, value) {
		builder.prep(4, 8);
		builder.writeFloat32(value);
		builder.writeInt32(attribute_id);
		return builder.offset();
	}
};
// src/generated/sde/eve/type-dogma-effect.ts
var TypeDogmaEffect = class {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	effectId() {
		return this.bb.readInt32(this.bb_pos);
	}
	isDefault() {
		return !!this.bb.readInt8(this.bb_pos + 4);
	}
	static sizeOf() {
		return 8;
	}
	static createTypeDogmaEffect(builder, effect_id, is_default) {
		builder.prep(4, 8);
		builder.pad(3);
		builder.writeInt8(Number(Boolean(is_default)));
		builder.writeInt32(effect_id);
		return builder.offset();
	}
};
// src/generated/sde/eve/type-fighter-ability.ts
var TypeFighterAbility = class {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	slot() {
		return this.bb.readInt8(this.bb_pos);
	}
	abilityId() {
		return this.bb.readInt32(this.bb_pos + 4);
	}
	cooldownSeconds() {
		return this.bb.readFloat32(this.bb_pos + 8);
	}
	chargeCount() {
		return this.bb.readInt32(this.bb_pos + 12);
	}
	rearmTimeSeconds() {
		return this.bb.readFloat32(this.bb_pos + 16);
	}
	static sizeOf() {
		return 20;
	}
	static createTypeFighterAbility(builder, slot, ability_id, cooldown_seconds, charge_count, rearm_time_seconds) {
		builder.prep(4, 20);
		builder.writeFloat32(rearm_time_seconds);
		builder.writeInt32(charge_count);
		builder.writeFloat32(cooldown_seconds);
		builder.writeInt32(ability_id);
		builder.pad(3);
		builder.writeInt8(slot);
		return builder.offset();
	}
};
// src/generated/sde/eve/type.ts
var Type = class Type {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	static getRootAsType(bb, obj) {
		return (obj || new Type()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	static getSizePrefixedRootAsType(bb, obj) {
		bb.setPosition(bb.position() + flatbuffers.SIZE_PREFIX_LENGTH);
		return (obj || new Type()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	id() {
		const offset = this.bb.__offset(this.bb_pos, 4);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	name(optionalEncoding) {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? this.bb.__string(this.bb_pos + offset, optionalEncoding) : null;
	}
	groupId() {
		const offset = this.bb.__offset(this.bb_pos, 8);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	categoryId() {
		const offset = this.bb.__offset(this.bb_pos, 10);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	published() {
		const offset = this.bb.__offset(this.bb_pos, 12);
		return offset ? !!this.bb.readInt8(this.bb_pos + offset) : false;
	}
	factionId() {
		const offset = this.bb.__offset(this.bb_pos, 14);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	marketGroupId() {
		const offset = this.bb.__offset(this.bb_pos, 16);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	metaGroupId() {
		const offset = this.bb.__offset(this.bb_pos, 18);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	raceId() {
		const offset = this.bb.__offset(this.bb_pos, 20);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	capacity() {
		const offset = this.bb.__offset(this.bb_pos, 22);
		return offset ? this.bb.readFloat32(this.bb_pos + offset) : null;
	}
	mass() {
		const offset = this.bb.__offset(this.bb_pos, 24);
		return offset ? this.bb.readFloat32(this.bb_pos + offset) : null;
	}
	radius() {
		const offset = this.bb.__offset(this.bb_pos, 26);
		return offset ? this.bb.readFloat32(this.bb_pos + offset) : null;
	}
	volume() {
		const offset = this.bb.__offset(this.bb_pos, 28);
		return offset ? this.bb.readFloat32(this.bb_pos + offset) : null;
	}
	dogmaAttributes(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 30);
		return offset ? (obj || new TypeDogmaAttribute()).__init(this.bb.__vector(this.bb_pos + offset) + index * 8, this.bb) : null;
	}
	dogmaAttributesLength() {
		const offset = this.bb.__offset(this.bb_pos, 30);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	dogmaEffects(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 32);
		return offset ? (obj || new TypeDogmaEffect()).__init(this.bb.__vector(this.bb_pos + offset) + index * 8, this.bb) : null;
	}
	dogmaEffectsLength() {
		const offset = this.bb.__offset(this.bb_pos, 32);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	fighterAbilities(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 34);
		return offset ? (obj || new TypeFighterAbility()).__init(this.bb.__vector(this.bb_pos + offset) + index * 20, this.bb) : null;
	}
	fighterAbilitiesLength() {
		const offset = this.bb.__offset(this.bb_pos, 34);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	modeTypeIds(index) {
		const offset = this.bb.__offset(this.bb_pos, 36);
		return offset ? this.bb.readInt32(this.bb.__vector(this.bb_pos + offset) + index * 4) : 0;
	}
	modeTypeIdsLength() {
		const offset = this.bb.__offset(this.bb_pos, 36);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	modeTypeIdsArray() {
		const offset = this.bb.__offset(this.bb_pos, 36);
		return offset ? new Int32Array(this.bb.bytes().buffer, this.bb.bytes().byteOffset + this.bb.__vector(this.bb_pos + offset), this.bb.__vector_len(this.bb_pos + offset)) : null;
	}
	variationParentTypeId() {
		const offset = this.bb.__offset(this.bb_pos, 38);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	static startType(builder) {
		builder.startObject(18);
	}
	static addId(builder, id) {
		builder.addFieldInt32(0, id, 0);
	}
	static addName(builder, nameOffset) {
		builder.addFieldOffset(1, nameOffset, 0);
	}
	static addGroupId(builder, groupId) {
		builder.addFieldInt32(2, groupId, 0);
	}
	static addCategoryId(builder, categoryId) {
		builder.addFieldInt32(3, categoryId, 0);
	}
	static addPublished(builder, published) {
		builder.addFieldInt8(4, +published, 0);
	}
	static addFactionId(builder, factionId) {
		builder.addFieldInt32(5, factionId, 0);
	}
	static addMarketGroupId(builder, marketGroupId) {
		builder.addFieldInt32(6, marketGroupId, 0);
	}
	static addMetaGroupId(builder, metaGroupId) {
		builder.addFieldInt32(7, metaGroupId, 0);
	}
	static addRaceId(builder, raceId) {
		builder.addFieldInt32(8, raceId, 0);
	}
	static addCapacity(builder, capacity) {
		builder.addFieldFloat32(9, capacity, null);
	}
	static addMass(builder, mass) {
		builder.addFieldFloat32(10, mass, null);
	}
	static addRadius(builder, radius) {
		builder.addFieldFloat32(11, radius, null);
	}
	static addVolume(builder, volume) {
		builder.addFieldFloat32(12, volume, null);
	}
	static addDogmaAttributes(builder, dogmaAttributesOffset) {
		builder.addFieldOffset(13, dogmaAttributesOffset, 0);
	}
	static startDogmaAttributesVector(builder, numElems) {
		builder.startVector(8, numElems, 4);
	}
	static addDogmaEffects(builder, dogmaEffectsOffset) {
		builder.addFieldOffset(14, dogmaEffectsOffset, 0);
	}
	static startDogmaEffectsVector(builder, numElems) {
		builder.startVector(8, numElems, 4);
	}
	static addFighterAbilities(builder, fighterAbilitiesOffset) {
		builder.addFieldOffset(15, fighterAbilitiesOffset, 0);
	}
	static startFighterAbilitiesVector(builder, numElems) {
		builder.startVector(20, numElems, 4);
	}
	static addModeTypeIds(builder, modeTypeIdsOffset) {
		builder.addFieldOffset(16, modeTypeIdsOffset, 0);
	}
	static createModeTypeIdsVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addInt32(data[i]);
		return builder.endVector();
	}
	static startModeTypeIdsVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static addVariationParentTypeId(builder, variationParentTypeId) {
		builder.addFieldInt32(17, variationParentTypeId, 0);
	}
	static endType(builder) {
		const offset = builder.endObject();
		builder.requiredField(offset, 6);
		return offset;
	}
	static createType(builder, id, nameOffset, groupId, categoryId, published, factionId, marketGroupId, metaGroupId, raceId, capacity, mass, radius, volume, dogmaAttributesOffset, dogmaEffectsOffset, fighterAbilitiesOffset, modeTypeIdsOffset, variationParentTypeId) {
		Type.startType(builder);
		Type.addId(builder, id);
		Type.addName(builder, nameOffset);
		Type.addGroupId(builder, groupId);
		Type.addCategoryId(builder, categoryId);
		Type.addPublished(builder, published);
		Type.addFactionId(builder, factionId);
		Type.addMarketGroupId(builder, marketGroupId);
		Type.addMetaGroupId(builder, metaGroupId);
		Type.addRaceId(builder, raceId);
		if (capacity !== null) Type.addCapacity(builder, capacity);
		if (mass !== null) Type.addMass(builder, mass);
		if (radius !== null) Type.addRadius(builder, radius);
		if (volume !== null) Type.addVolume(builder, volume);
		Type.addDogmaAttributes(builder, dogmaAttributesOffset);
		Type.addDogmaEffects(builder, dogmaEffectsOffset);
		Type.addFighterAbilities(builder, fighterAbilitiesOffset);
		Type.addModeTypeIds(builder, modeTypeIdsOffset);
		Type.addVariationParentTypeId(builder, variationParentTypeId);
		return Type.endType(builder);
	}
};
// src/generated/sde/eve/sde.ts
var Sde$1 = class Sde$1 {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	static getRootAsSde(bb, obj) {
		return (obj || new Sde$1()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	static getSizePrefixedRootAsSde(bb, obj) {
		bb.setPosition(bb.position() + flatbuffers.SIZE_PREFIX_LENGTH);
		return (obj || new Sde$1()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	static bufferHasIdentifier(bb) {
		return bb.__has_identifier("ESF1");
	}
	buildNumber() {
		const offset = this.bb.__offset(this.bb_pos, 4);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	types(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? (obj || new Type()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + offset) + index * 4), this.bb) : null;
	}
	typesLength() {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	groups(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 8);
		return offset ? (obj || new Group()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + offset) + index * 4), this.bb) : null;
	}
	groupsLength() {
		const offset = this.bb.__offset(this.bb_pos, 8);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	categories(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 10);
		return offset ? (obj || new Category()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + offset) + index * 4), this.bb) : null;
	}
	categoriesLength() {
		const offset = this.bb.__offset(this.bb_pos, 10);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	dogmaAttributes(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 12);
		return offset ? (obj || new DogmaAttribute()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + offset) + index * 4), this.bb) : null;
	}
	dogmaAttributesLength() {
		const offset = this.bb.__offset(this.bb_pos, 12);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	dogmaEffects(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 14);
		return offset ? (obj || new DogmaEffect()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + offset) + index * 4), this.bb) : null;
	}
	dogmaEffectsLength() {
		const offset = this.bb.__offset(this.bb_pos, 14);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	mutaplasmids(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 16);
		return offset ? (obj || new Mutaplasmid()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + offset) + index * 4), this.bb) : null;
	}
	mutaplasmidsLength() {
		const offset = this.bb.__offset(this.bb_pos, 16);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	dbuffCollections(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 18);
		return offset ? (obj || new DbuffCollection()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + offset) + index * 4), this.bb) : null;
	}
	dbuffCollectionsLength() {
		const offset = this.bb.__offset(this.bb_pos, 18);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	marketGroups(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 20);
		return offset ? (obj || new MarketGroup()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + offset) + index * 4), this.bb) : null;
	}
	marketGroupsLength() {
		const offset = this.bb.__offset(this.bb_pos, 20);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	metaGroups(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 22);
		return offset ? (obj || new MetaGroup()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + offset) + index * 4), this.bb) : null;
	}
	metaGroupsLength() {
		const offset = this.bb.__offset(this.bb_pos, 22);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	dogmaUnits(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 24);
		return offset ? (obj || new DogmaUnit()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + offset) + index * 4), this.bb) : null;
	}
	dogmaUnitsLength() {
		const offset = this.bb.__offset(this.bb_pos, 24);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	dogmaAttributeCategories(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 26);
		return offset ? (obj || new DogmaAttributeCategory()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + offset) + index * 4), this.bb) : null;
	}
	dogmaAttributeCategoriesLength() {
		const offset = this.bb.__offset(this.bb_pos, 26);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	releaseDate(optionalEncoding) {
		const offset = this.bb.__offset(this.bb_pos, 28);
		return offset ? this.bb.__string(this.bb_pos + offset, optionalEncoding) : null;
	}
	fighterAbilities(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 30);
		return offset ? (obj || new FighterAbility()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + offset) + index * 4), this.bb) : null;
	}
	fighterAbilitiesLength() {
		const offset = this.bb.__offset(this.bb_pos, 30);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	majorVersion() {
		const offset = this.bb.__offset(this.bb_pos, 32);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	static startSde(builder) {
		builder.startObject(15);
	}
	static addBuildNumber(builder, buildNumber) {
		builder.addFieldInt32(0, buildNumber, 0);
	}
	static addTypes(builder, typesOffset) {
		builder.addFieldOffset(1, typesOffset, 0);
	}
	static createTypesVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addOffset(data[i]);
		return builder.endVector();
	}
	static startTypesVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static addGroups(builder, groupsOffset) {
		builder.addFieldOffset(2, groupsOffset, 0);
	}
	static createGroupsVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addOffset(data[i]);
		return builder.endVector();
	}
	static startGroupsVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static addCategories(builder, categoriesOffset) {
		builder.addFieldOffset(3, categoriesOffset, 0);
	}
	static createCategoriesVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addOffset(data[i]);
		return builder.endVector();
	}
	static startCategoriesVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static addDogmaAttributes(builder, dogmaAttributesOffset) {
		builder.addFieldOffset(4, dogmaAttributesOffset, 0);
	}
	static createDogmaAttributesVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addOffset(data[i]);
		return builder.endVector();
	}
	static startDogmaAttributesVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static addDogmaEffects(builder, dogmaEffectsOffset) {
		builder.addFieldOffset(5, dogmaEffectsOffset, 0);
	}
	static createDogmaEffectsVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addOffset(data[i]);
		return builder.endVector();
	}
	static startDogmaEffectsVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static addMutaplasmids(builder, mutaplasmidsOffset) {
		builder.addFieldOffset(6, mutaplasmidsOffset, 0);
	}
	static createMutaplasmidsVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addOffset(data[i]);
		return builder.endVector();
	}
	static startMutaplasmidsVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static addDbuffCollections(builder, dbuffCollectionsOffset) {
		builder.addFieldOffset(7, dbuffCollectionsOffset, 0);
	}
	static createDbuffCollectionsVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addOffset(data[i]);
		return builder.endVector();
	}
	static startDbuffCollectionsVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static addMarketGroups(builder, marketGroupsOffset) {
		builder.addFieldOffset(8, marketGroupsOffset, 0);
	}
	static createMarketGroupsVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addOffset(data[i]);
		return builder.endVector();
	}
	static startMarketGroupsVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static addMetaGroups(builder, metaGroupsOffset) {
		builder.addFieldOffset(9, metaGroupsOffset, 0);
	}
	static createMetaGroupsVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addOffset(data[i]);
		return builder.endVector();
	}
	static startMetaGroupsVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static addDogmaUnits(builder, dogmaUnitsOffset) {
		builder.addFieldOffset(10, dogmaUnitsOffset, 0);
	}
	static createDogmaUnitsVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addOffset(data[i]);
		return builder.endVector();
	}
	static startDogmaUnitsVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static addDogmaAttributeCategories(builder, dogmaAttributeCategoriesOffset) {
		builder.addFieldOffset(11, dogmaAttributeCategoriesOffset, 0);
	}
	static createDogmaAttributeCategoriesVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addOffset(data[i]);
		return builder.endVector();
	}
	static startDogmaAttributeCategoriesVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static addReleaseDate(builder, releaseDateOffset) {
		builder.addFieldOffset(12, releaseDateOffset, 0);
	}
	static addFighterAbilities(builder, fighterAbilitiesOffset) {
		builder.addFieldOffset(13, fighterAbilitiesOffset, 0);
	}
	static createFighterAbilitiesVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addOffset(data[i]);
		return builder.endVector();
	}
	static startFighterAbilitiesVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static addMajorVersion(builder, majorVersion) {
		builder.addFieldInt32(14, majorVersion, 0);
	}
	static endSde(builder) {
		return builder.endObject();
	}
	static finishSdeBuffer(builder, offset) {
		builder.finish(offset, "ESF1");
	}
	static finishSizePrefixedSdeBuffer(builder, offset) {
		builder.finish(offset, "ESF1", true);
	}
	static createSde(builder, buildNumber, typesOffset, groupsOffset, categoriesOffset, dogmaAttributesOffset, dogmaEffectsOffset, mutaplasmidsOffset, dbuffCollectionsOffset, marketGroupsOffset, metaGroupsOffset, dogmaUnitsOffset, dogmaAttributeCategoriesOffset, releaseDateOffset, fighterAbilitiesOffset, majorVersion) {
		Sde$1.startSde(builder);
		Sde$1.addBuildNumber(builder, buildNumber);
		Sde$1.addTypes(builder, typesOffset);
		Sde$1.addGroups(builder, groupsOffset);
		Sde$1.addCategories(builder, categoriesOffset);
		Sde$1.addDogmaAttributes(builder, dogmaAttributesOffset);
		Sde$1.addDogmaEffects(builder, dogmaEffectsOffset);
		Sde$1.addMutaplasmids(builder, mutaplasmidsOffset);
		Sde$1.addDbuffCollections(builder, dbuffCollectionsOffset);
		Sde$1.addMarketGroups(builder, marketGroupsOffset);
		Sde$1.addMetaGroups(builder, metaGroupsOffset);
		Sde$1.addDogmaUnits(builder, dogmaUnitsOffset);
		Sde$1.addDogmaAttributeCategories(builder, dogmaAttributeCategoriesOffset);
		Sde$1.addReleaseDate(builder, releaseDateOffset);
		Sde$1.addFighterAbilities(builder, fighterAbilitiesOffset);
		Sde$1.addMajorVersion(builder, majorVersion);
		return Sde$1.endSde(builder);
	}
};
// src/records.ts
// src/generated/texts/eve/dogma-attribute-text.ts
var DogmaAttributeText = class DogmaAttributeText {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	static getRootAsDogmaAttributeText(bb, obj) {
		return (obj || new DogmaAttributeText()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	static getSizePrefixedRootAsDogmaAttributeText(bb, obj) {
		bb.setPosition(bb.position() + flatbuffers.SIZE_PREFIX_LENGTH);
		return (obj || new DogmaAttributeText()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	id() {
		const offset = this.bb.__offset(this.bb_pos, 4);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	tooltipTitle(optionalEncoding) {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? this.bb.__string(this.bb_pos + offset, optionalEncoding) : null;
	}
	tooltipDescription(optionalEncoding) {
		const offset = this.bb.__offset(this.bb_pos, 8);
		return offset ? this.bb.__string(this.bb_pos + offset, optionalEncoding) : null;
	}
	static startDogmaAttributeText(builder) {
		builder.startObject(3);
	}
	static addId(builder, id) {
		builder.addFieldInt32(0, id, 0);
	}
	static addTooltipTitle(builder, tooltipTitleOffset) {
		builder.addFieldOffset(1, tooltipTitleOffset, 0);
	}
	static addTooltipDescription(builder, tooltipDescriptionOffset) {
		builder.addFieldOffset(2, tooltipDescriptionOffset, 0);
	}
	static endDogmaAttributeText(builder) {
		return builder.endObject();
	}
	static createDogmaAttributeText(builder, id, tooltipTitleOffset, tooltipDescriptionOffset) {
		DogmaAttributeText.startDogmaAttributeText(builder);
		DogmaAttributeText.addId(builder, id);
		DogmaAttributeText.addTooltipTitle(builder, tooltipTitleOffset);
		DogmaAttributeText.addTooltipDescription(builder, tooltipDescriptionOffset);
		return DogmaAttributeText.endDogmaAttributeText(builder);
	}
};
// src/generated/texts/eve/type-bonus.ts
var TypeBonus = class TypeBonus {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	static getRootAsTypeBonus(bb, obj) {
		return (obj || new TypeBonus()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	static getSizePrefixedRootAsTypeBonus(bb, obj) {
		bb.setPosition(bb.position() + flatbuffers.SIZE_PREFIX_LENGTH);
		return (obj || new TypeBonus()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	bonus() {
		const offset = this.bb.__offset(this.bb_pos, 4);
		return offset ? this.bb.readFloat32(this.bb_pos + offset) : null;
	}
	unitId() {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	text(optionalEncoding) {
		const offset = this.bb.__offset(this.bb_pos, 8);
		return offset ? this.bb.__string(this.bb_pos + offset, optionalEncoding) : null;
	}
	static startTypeBonus(builder) {
		builder.startObject(3);
	}
	static addBonus(builder, bonus) {
		builder.addFieldFloat32(0, bonus, null);
	}
	static addUnitId(builder, unitId) {
		builder.addFieldInt32(1, unitId, 0);
	}
	static addText(builder, textOffset) {
		builder.addFieldOffset(2, textOffset, 0);
	}
	static endTypeBonus(builder) {
		const offset = builder.endObject();
		builder.requiredField(offset, 8);
		return offset;
	}
	static createTypeBonus(builder, bonus, unitId, textOffset) {
		TypeBonus.startTypeBonus(builder);
		if (bonus !== null) TypeBonus.addBonus(builder, bonus);
		TypeBonus.addUnitId(builder, unitId);
		TypeBonus.addText(builder, textOffset);
		return TypeBonus.endTypeBonus(builder);
	}
};
// src/generated/texts/eve/type-bonus-skill.ts
var TypeBonusSkill = class TypeBonusSkill {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	static getRootAsTypeBonusSkill(bb, obj) {
		return (obj || new TypeBonusSkill()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	static getSizePrefixedRootAsTypeBonusSkill(bb, obj) {
		bb.setPosition(bb.position() + flatbuffers.SIZE_PREFIX_LENGTH);
		return (obj || new TypeBonusSkill()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	skillTypeId() {
		const offset = this.bb.__offset(this.bb_pos, 4);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	bonuses(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? (obj || new TypeBonus()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + offset) + index * 4), this.bb) : null;
	}
	bonusesLength() {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	static startTypeBonusSkill(builder) {
		builder.startObject(2);
	}
	static addSkillTypeId(builder, skillTypeId) {
		builder.addFieldInt32(0, skillTypeId, 0);
	}
	static addBonuses(builder, bonusesOffset) {
		builder.addFieldOffset(1, bonusesOffset, 0);
	}
	static createBonusesVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addOffset(data[i]);
		return builder.endVector();
	}
	static startBonusesVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static endTypeBonusSkill(builder) {
		const offset = builder.endObject();
		builder.requiredField(offset, 6);
		return offset;
	}
	static createTypeBonusSkill(builder, skillTypeId, bonusesOffset) {
		TypeBonusSkill.startTypeBonusSkill(builder);
		TypeBonusSkill.addSkillTypeId(builder, skillTypeId);
		TypeBonusSkill.addBonuses(builder, bonusesOffset);
		return TypeBonusSkill.endTypeBonusSkill(builder);
	}
};
// src/generated/texts/eve/type-bonuses.ts
var TypeBonuses = class TypeBonuses {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	static getRootAsTypeBonuses(bb, obj) {
		return (obj || new TypeBonuses()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	static getSizePrefixedRootAsTypeBonuses(bb, obj) {
		bb.setPosition(bb.position() + flatbuffers.SIZE_PREFIX_LENGTH);
		return (obj || new TypeBonuses()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	id() {
		const offset = this.bb.__offset(this.bb_pos, 4);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	skills(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? (obj || new TypeBonusSkill()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + offset) + index * 4), this.bb) : null;
	}
	skillsLength() {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	roleBonuses(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 8);
		return offset ? (obj || new TypeBonus()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + offset) + index * 4), this.bb) : null;
	}
	roleBonusesLength() {
		const offset = this.bb.__offset(this.bb_pos, 8);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	miscBonuses(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 10);
		return offset ? (obj || new TypeBonus()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + offset) + index * 4), this.bb) : null;
	}
	miscBonusesLength() {
		const offset = this.bb.__offset(this.bb_pos, 10);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	static startTypeBonuses(builder) {
		builder.startObject(4);
	}
	static addId(builder, id) {
		builder.addFieldInt32(0, id, 0);
	}
	static addSkills(builder, skillsOffset) {
		builder.addFieldOffset(1, skillsOffset, 0);
	}
	static createSkillsVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addOffset(data[i]);
		return builder.endVector();
	}
	static startSkillsVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static addRoleBonuses(builder, roleBonusesOffset) {
		builder.addFieldOffset(2, roleBonusesOffset, 0);
	}
	static createRoleBonusesVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addOffset(data[i]);
		return builder.endVector();
	}
	static startRoleBonusesVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static addMiscBonuses(builder, miscBonusesOffset) {
		builder.addFieldOffset(3, miscBonusesOffset, 0);
	}
	static createMiscBonusesVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addOffset(data[i]);
		return builder.endVector();
	}
	static startMiscBonusesVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static endTypeBonuses(builder) {
		return builder.endObject();
	}
	static createTypeBonuses(builder, id, skillsOffset, roleBonusesOffset, miscBonusesOffset) {
		TypeBonuses.startTypeBonuses(builder);
		TypeBonuses.addId(builder, id);
		TypeBonuses.addSkills(builder, skillsOffset);
		TypeBonuses.addRoleBonuses(builder, roleBonusesOffset);
		TypeBonuses.addMiscBonuses(builder, miscBonusesOffset);
		return TypeBonuses.endTypeBonuses(builder);
	}
};
// src/generated/texts/eve/texts.ts
var Texts$1 = class Texts$1 {
	bb = null;
	bb_pos = 0;
	__init(i, bb) {
		this.bb_pos = i;
		this.bb = bb;
		return this;
	}
	static getRootAsTexts(bb, obj) {
		return (obj || new Texts$1()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	static getSizePrefixedRootAsTexts(bb, obj) {
		bb.setPosition(bb.position() + flatbuffers.SIZE_PREFIX_LENGTH);
		return (obj || new Texts$1()).__init(bb.readInt32(bb.position()) + bb.position(), bb);
	}
	static bufferHasIdentifier(bb) {
		return bb.__has_identifier("ESFT");
	}
	buildNumber() {
		const offset = this.bb.__offset(this.bb_pos, 4);
		return offset ? this.bb.readInt32(this.bb_pos + offset) : 0;
	}
	dogmaAttributes(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? (obj || new DogmaAttributeText()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + offset) + index * 4), this.bb) : null;
	}
	dogmaAttributesLength() {
		const offset = this.bb.__offset(this.bb_pos, 6);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	releaseDate(optionalEncoding) {
		const offset = this.bb.__offset(this.bb_pos, 8);
		return offset ? this.bb.__string(this.bb_pos + offset, optionalEncoding) : null;
	}
	typeBonuses(index, obj) {
		const offset = this.bb.__offset(this.bb_pos, 10);
		return offset ? (obj || new TypeBonuses()).__init(this.bb.__indirect(this.bb.__vector(this.bb_pos + offset) + index * 4), this.bb) : null;
	}
	typeBonusesLength() {
		const offset = this.bb.__offset(this.bb_pos, 10);
		return offset ? this.bb.__vector_len(this.bb_pos + offset) : 0;
	}
	static startTexts(builder) {
		builder.startObject(4);
	}
	static addBuildNumber(builder, buildNumber) {
		builder.addFieldInt32(0, buildNumber, 0);
	}
	static addDogmaAttributes(builder, dogmaAttributesOffset) {
		builder.addFieldOffset(1, dogmaAttributesOffset, 0);
	}
	static createDogmaAttributesVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addOffset(data[i]);
		return builder.endVector();
	}
	static startDogmaAttributesVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static addReleaseDate(builder, releaseDateOffset) {
		builder.addFieldOffset(2, releaseDateOffset, 0);
	}
	static addTypeBonuses(builder, typeBonusesOffset) {
		builder.addFieldOffset(3, typeBonusesOffset, 0);
	}
	static createTypeBonusesVector(builder, data) {
		builder.startVector(4, data.length, 4);
		for (let i = data.length - 1; i >= 0; i--) builder.addOffset(data[i]);
		return builder.endVector();
	}
	static startTypeBonusesVector(builder, numElems) {
		builder.startVector(4, numElems, 4);
	}
	static endTexts(builder) {
		const offset = builder.endObject();
		builder.requiredField(offset, 6);
		return offset;
	}
	static finishTextsBuffer(builder, offset) {
		builder.finish(offset, "ESFT");
	}
	static finishSizePrefixedTextsBuffer(builder, offset) {
		builder.finish(offset, "ESFT", true);
	}
	static createTexts(builder, buildNumber, dogmaAttributesOffset, releaseDateOffset, typeBonusesOffset) {
		Texts$1.startTexts(builder);
		Texts$1.addBuildNumber(builder, buildNumber);
		Texts$1.addDogmaAttributes(builder, dogmaAttributesOffset);
		Texts$1.addReleaseDate(builder, releaseDateOffset);
		Texts$1.addTypeBonuses(builder, typeBonusesOffset);
		return Texts$1.endTexts(builder);
	}
};
export { Category, DbuffCollection, DbuffModifier, DogmaAttribute, DogmaAttributeCategory, DogmaEffect, DogmaUnit, FighterAbility, Group, MarketGroup, MetaGroup, Modifier, Mutaplasmid, MutaplasmidAttribute, MutaplasmidMapping, Sde$1 as SdeTable, Texts$1 as TextsTable, Type, TypeBonus, TypeBonusSkill, TypeBonuses, TypeDogmaAttribute, TypeDogmaEffect, TypeFighterAbility, DogmaAttributeText };
